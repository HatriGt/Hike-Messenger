import { createHmac, randomUUID } from 'node:crypto';
import type { Config } from './config.ts';
import type { Db } from './db.ts';
import type { Client, Hub } from './hub.ts';
import { audience, isGroup, saveMessage } from './messages.ts';
import type { createPush } from './push.ts';
import type { UserRow } from './users.ts';

/** How long phones ring before a call counts as missed. */
export const RING_FOR = 45_000;
/** Everyone in a call sends their sound and picture straight to everyone else, which phones can only do for a few. */
export const MOST_IN_CALL = 8;
/** A connection that drops in the middle of a call has this long to come back. */
const COME_BACK_FOR = 20_000;
/** Calls one person may start in a minute, so nobody can keep a phone ringing. */
const MOST_STARTS = 6;
/** Relay passwords stop working after this many seconds. */
const RELAY_FOR = 6 * 3600;
const CALL_ID = /^[0-9a-f-]{36}$/;

/** Why a call is over, or never began, for the device that is told. */
type Reason = 'ended' | 'declined' | 'missed' | 'busy' | 'unavailable' | 'full' | 'elsewhere' | 'ongoing';

interface Call {
  id: string;
  /** The group, or the person who was called. */
  to: string;
  group: boolean;
  video: boolean;
  from: UserRow;
  at: number;
  answeredAt: number | null;
  /** Everyone who may join. */
  invited: string[];
  ringing: Set<string>;
  /** Who is in it, and on which of their devices. */
  here: Map<string, Client>;
  /** Everyone who has been in it. */
  joined: Set<string>;
  /** People whose connection dropped, and when they are given up on. */
  gone: Map<string, NodeJS.Timeout>;
  /** People who were already told that they missed it. */
  missed: Set<string>;
  ringTimer: NodeJS.Timeout;
}

type Push = Awaited<ReturnType<typeof createPush>>;

export function createCalls(db: Db, hub: Hub, config: Config, push: Push, ringFor = RING_FOR) {
  const calls = new Map<string, Call>();
  const starts = new Map<string, number[]>();
  const report = (error: unknown) => console.error('A call went wrong:', error);

  /** How a call looks to one of its people: for two, the chat is named after the other one. */
  const view = (call: Call, to: string) => ({
    id: call.id,
    chat: call.group ? call.to : (call.invited.find((id) => id !== to) ?? ''),
    video: call.video,
    from: call.from.id,
    at: call.at,
    people: [...call.here.keys()],
    ringing: [...call.ringing],
  });
  const tellAll = (call: Call) => call.invited.forEach((id) => hub.send([id], { type: 'call', call: view(call, id) }));
  const over = (client: Client, id: string, reason: Reason, join?: string) => hub.sendTo(client, { type: 'call-over', id, reason, ...(join && { join }) });
  const callOf = (userId: string) => [...calls.values()].find((call) => call.here.has(userId));
  const kindOf = (call: Pick<Call, 'video'>) => (call.video ? 'video call' : 'voice call');

  /** Where phones find each other, and the relay for when they can't. Its password is made for one person and soon runs out. */
  function iceServers(userId: string) {
    const turn = config.turn;
    // The same server that passes calls on can also tell a phone its own address.
    const stun = turn ? [...new Set(turn.urls.map((url) => url.replace(/^turns?:/, 'stun:').replace(/\?.*$/, '')))] : config.stun;
    const servers: { urls: string[]; username?: string; credential?: string }[] = stun.length ? [{ urls: stun }] : [];
    if (turn) {
      const username = `${Math.floor(Date.now() / 1000) + RELAY_FOR}:${userId}`;
      servers.push({ urls: turn.urls, username, credential: createHmac('sha1', turn.secret).update(username).digest('base64') });
    }
    return servers;
  }

  /** Leaves a line in the chat, so both sides can see that there was a call. */
  async function log(from: UserRow, to: string, video: boolean, seconds: number, who: string[]) {
    const saved = await saveMessage(db, { id: randomUUID(), from: from.id, to, kind: 'system', text: JSON.stringify({ did: 'call', video, seconds, who }) });
    const chat = await audience(db, from.id, to);
    if (saved && chat) hub.send(chat.people, { type: 'message', ...chat.about, message: saved.message });
  }

  const tellMissed = (call: Call, people: string[]) => {
    const fresh = people.filter((id) => !call.missed.has(id));
    fresh.forEach((id) => call.missed.add(id));
    if (fresh.length) push.ring(call.from, call.to, fresh, `Missed ${kindOf(call)}`, false).catch(report);
  };

  function end(call: Call, reason: Reason) {
    if (!calls.delete(call.id)) return;
    clearTimeout(call.ringTimer);
    call.gone.forEach((timer) => clearTimeout(timer));
    hub.send(call.invited, { type: 'call-over', id: call.id, reason });
    const seconds = call.answeredAt ? Math.max(1, Math.round((Date.now() - call.answeredAt) / 1000)) : 0;
    log(call.from, call.to, call.video, seconds, [...call.joined]).catch(report);
    tellMissed(call, call.invited.filter((id) => !call.joined.has(id)));
  }

  /** A call is over once nobody is left to talk to. */
  function settle(call: Call, reason: Reason = 'ended') {
    if (call.here.size === 0 || (call.here.size < 2 && call.ringing.size === 0)) end(call, call.answeredAt ? 'ended' : reason);
    else tellAll(call);
  }

  function leave(call: Call, userId: string, client: Client | null) {
    if (call.here.has(userId)) {
      if (client && call.here.get(userId) !== client) return;
      call.here.delete(userId);
      clearTimeout(call.gone.get(userId));
      call.gone.delete(userId);
      return settle(call, 'missed');
    }
    if (!call.ringing.delete(userId)) return;
    // Declined. For two people that ends it.
    if (!call.group) call.ringing.clear();
    settle(call, 'declined');
  }

  async function start(client: Client, user: UserRow, id: string, to: string, video: boolean) {
    const me = user.id;
    if (calls.has(id) || to === me) return;
    const recent = (starts.get(me) ?? []).filter((at) => at > Date.now() - 60_000);
    starts.set(me, [...recent, Date.now()]);
    if (recent.length >= MOST_STARTS) return over(client, id, 'unavailable');
    if (callOf(me)) return over(client, id, 'elsewhere');

    const group = isGroup(to);
    let invited: string[];
    if (group) {
      const chat = await audience(db, me, to);
      if (!chat) return over(client, id, 'unavailable');
      invited = chat.people;
    } else {
      // Only someone you already chat with, and never through a block.
      const { rowCount } = await db.query(
        `select 1 from friends f join users u on u.id = f.friend_id
         where f.user_id = $1 and f.friend_id = $2 and f.started and not f.blocked and u.deleted_at is null`,
        [me, to]
      );
      if (!rowCount) return over(client, id, 'unavailable');
      invited = [me, to];
    }
    // Things may have changed while the database was asked.
    if (calls.has(id) || client.socket.readyState !== client.socket.OPEN) return;
    if (callOf(me)) return over(client, id, 'elsewhere');
    const ongoing = [...calls.values()].find((call) => (group ? call.to === to : !call.group && call.invited.includes(me) && call.invited.includes(to)));
    if (ongoing) return over(client, id, 'ongoing', ongoing.id);

    const free = invited.filter((person) => person !== me && !callOf(person));
    if (!group && !free.length) {
      over(client, id, 'busy');
      await log(user, to, video, 0, [me]);
      return push.ring(user, to, [to], `Missed ${kindOf({ video })}`, false);
    }
    const call: Call = {
      id, to, group, video, from: user, at: Date.now(), answeredAt: null, invited,
      ringing: new Set(free), here: new Map([[me, client]]), joined: new Set([me]), gone: new Map(), missed: new Set(),
      ringTimer: setTimeout(() => {
        tellMissed(call, [...call.ringing]);
        call.ringing.clear();
        settle(call, 'missed');
      }, ringFor),
    };
    calls.set(id, call);
    hub.sendTo(client, { type: 'call-joined', id, people: [], ice: iceServers(me) });
    tellAll(call);
    if (!free.length) return settle(call, 'busy');
    await push.ring(user, to, free, `Incoming ${kindOf(call)}`, true);
  }

  async function join(client: Client, user: UserRow, id: string) {
    const me = user.id;
    const call = calls.get(id);
    if (!call) return over(client, id, 'ended');
    const others = () => [...call.here.keys()].filter((person) => person !== me);
    const before = call.here.get(me);
    if (before) {
      // The same device again, after its connection dropped.
      if (before !== client && before.socket.readyState === before.socket.OPEN) return over(client, id, 'elsewhere');
      call.here.set(me, client);
      clearTimeout(call.gone.get(me));
      call.gone.delete(me);
      return hub.sendTo(client, { type: 'call-joined', id, people: others(), ice: iceServers(me), again: true });
    }
    if (callOf(me)) return over(client, id, 'elsewhere');
    if (!call.invited.includes(me)) {
      // Added to the group after the call began.
      if (!call.group || !(await audience(db, me, call.to))) return over(client, id, 'unavailable');
      if (calls.get(id) !== call) return over(client, id, 'ended');
      if (!call.invited.includes(me)) call.invited.push(me);
    }
    if (call.here.has(me) || callOf(me)) return over(client, id, 'elsewhere');
    if (call.here.size >= MOST_IN_CALL) return over(client, id, 'full');
    call.here.set(me, client);
    call.joined.add(me);
    call.ringing.delete(me);
    if (!call.group) call.ringing.clear();
    call.answeredAt ??= Date.now();
    hub.sendTo(client, { type: 'call-joined', id, people: others(), ice: iceServers(me) });
    tellAll(call);
  }

  return {
    /** Something a device said about a call. */
    async handle(client: Client, user: UserRow, event: Record<string, unknown>) {
      const { type, id, to } = event;
      if (typeof id !== 'string' || !CALL_ID.test(id)) return;
      if (type === 'call-start') {
        if (typeof to === 'string' && to.length <= 128 && typeof event.video === 'boolean') await start(client, user, id, to, event.video);
      } else if (type === 'call-join') await join(client, user, id);
      else if (type === 'call-leave') {
        const call = calls.get(id);
        if (call) leave(call, user.id, client);
      } else if (type === 'call-signal') {
        // What two devices need to tell each other to connect. Only passed on between people who are in the call.
        const call = calls.get(id);
        const target = typeof to === 'string' && to !== user.id ? call?.here.get(to) : undefined;
        if (call?.here.get(user.id) === client && target && event.data && typeof event.data === 'object') hub.sendTo(target, { type: 'call-signal', id, from: user.id, data: event.data });
      }
    },

    /** A connection closed. If it was in a call, it may come back. */
    left(client: Client) {
      for (const call of calls.values()) {
        if (call.here.get(client.userId) !== client || call.gone.has(client.userId)) continue;
        call.gone.set(client.userId, setTimeout(() => {
          call.gone.delete(client.userId);
          if (calls.get(call.id) === call) leave(call, client.userId, null);
        }, COME_BACK_FOR));
      }
    },

    /** The calls someone can answer or join right now. */
    listFor: (userId: string) => [...calls.values()].filter((call) => call.invited.includes(userId)).map((call) => view(call, userId)),

    close() {
      for (const call of calls.values()) {
        clearTimeout(call.ringTimer);
        call.gone.forEach((timer) => clearTimeout(timer));
      }
      calls.clear();
    },
  };
}

export type Calls = ReturnType<typeof createCalls>;
