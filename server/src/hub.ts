import type { WebSocket } from 'ws';

/** Sent when a session ends. The app then checks who is signed in. */
export const SIGNED_OUT = 4401;

export interface Client {
  socket: WebSocket;
  userId: string;
  session: string;
  /** Events held back until the first snapshot is sent, or null once it has been. */
  queue: string[] | null;
}

/** Everyone connected right now. */
export class Hub {
  private clients = new Map<string, Set<Client>>();

  add(client: Client) {
    const group = this.clients.get(client.userId) ?? new Set();
    this.clients.set(client.userId, group.add(client));
  }

  remove(client: Client) {
    const group = this.clients.get(client.userId);
    group?.delete(client);
    if (!group?.size) this.clients.delete(client.userId);
  }

  send(userIds: string[], event: object) {
    const data = JSON.stringify(event);
    for (const id of new Set(userIds)) this.clients.get(id)?.forEach((client) => deliver(client, data));
  }

  /** To one device only. */
  sendTo(client: Client, event: object) {
    deliver(client, JSON.stringify(event));
  }

  /** Disconnects a user's other sessions. */
  signOutOthers(userId: string, keep: string) {
    this.clients.get(userId)?.forEach((client) => {
      if (client.session !== keep) client.socket.close(SIGNED_OUT);
    });
  }

  /** Disconnects one session, or all of a user's sessions. */
  signOut(userId: string, session?: string) {
    this.clients.get(userId)?.forEach((client) => {
      if (!session || client.session === session) client.socket.close(SIGNED_OUT);
    });
  }

  closeAll() {
    this.clients.forEach((group) => group.forEach((client) => client.socket.close(1001)));
  }
}

function deliver(client: Client, data: string) {
  if (client.queue) client.queue.push(data);
  // Too far behind to catch up. It reconnects and gets a fresh snapshot.
  else if (client.socket.bufferedAmount > 4 * 1024 * 1024) client.socket.terminate();
  else if (client.socket.readyState !== client.socket.OPEN) return;
  else client.socket.send(data);
}
