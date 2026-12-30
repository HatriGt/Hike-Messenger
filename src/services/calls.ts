import { isApp } from '../phone/is';
import { session } from './account';
import { contactIn } from './chat';
import { live, onCallEvent, tellCall, type CallEvent, type CallInfo, type CallOver } from './live';
import { push } from './push';
import { play, setRinging } from './sounds';
import { createStore } from './store';
import { read, write } from '../storage';

/** Someone else in the call, as the screen needs them. */
export interface Peer {
  id: string;
  /** What they send. The same object for as long as they are here, so it can stay attached to a player. */
  stream: MediaStream;
  mic: boolean;
  camera: boolean;
  state: 'joining' | 'live' | 'lost';
}

/** The call this device is in. */
export interface ActiveCall {
  id: string;
  chat: string;
  /** How it started. The camera can be switched on and off during any call. */
  video: boolean;
  state: 'starting' | 'ringing' | 'joining' | 'live';
  /** When the first other person could be heard. */
  liveAt: number | null;
  mic: boolean;
  camera: boolean;
  /** The camera that faces me. */
  front: boolean;
  /** My own picture. A new object whenever the camera changes. */
  local: MediaStream | null;
  /** The camera is being opened, or the other one is. */
  turning: boolean;
  peers: Peer[];
  /** Out of the way, so the rest of Hike can be used while talking. */
  small: boolean;
  /** On a phone: out loud, instead of held to the ear. */
  loud: boolean;
}

interface CallState {
  /** Every call that I could answer or join, by id. */
  known: Record<string, CallInfo>;
  active: ActiveCall | null;
  /** A call that is ringing for me. */
  incoming: CallInfo | null;
  /** Why the last call didn't work, for a moment. */
  said: string;
}

export const calls = createStore<CallState>({ known: {}, active: null, incoming: null, said: '' });

/** A sharp picture from the camera. What is sent of it depends on how many people it goes to. */
const camera = (front: boolean): MediaTrackConstraints => ({ facingMode: front ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } });
const MICROPHONE: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
/** The picture each person gets, by how many others there are: all of it for one, smaller and a little less often for a room full, which a phone has to send to each of them. */
const pictureFor = (others: number) => (others <= 1 ? { maxBitrate: 2_500_000, scaleResolutionDownBy: 1, maxFramerate: 30 } : others <= 3 ? { maxBitrate: 900_000, scaleResolutionDownBy: 1.5, maxFramerate: 30 } : { maxBitrate: 450_000, scaleResolutionDownBy: 2, maxFramerate: 20 });
/** The same for someone who pays for every megabyte: a size down, which is hard to tell apart on a phone. */
const smallPictureFor = (others: number) => (others <= 1 ? { maxBitrate: 850_000, scaleResolutionDownBy: 4 / 3, maxFramerate: 24 } : others <= 3 ? { maxBitrate: 450_000, scaleResolutionDownBy: 2, maxFramerate: 20 } : { maxBitrate: 250_000, scaleResolutionDownBy: 8 / 3, maxFramerate: 15 });

/** When calls use less data: always, never, or only on mobile data. */
export type Saver = 'auto' | 'on' | 'off';
export const callSaver = createStore<{ when: Saver }>({ when: (['on', 'off'] as Saver[]).find((when) => when === read('hike-call-saver')) ?? 'auto' });
const net = (navigator as { connection?: EventTarget & { type?: string; saveData?: boolean } }).connection;
/** Whether this device wants small pictures now, both sent and received. */
const saving = () => {
  const { when } = callSaver.get();
  return when === 'on' || (when === 'auto' && (net?.type === 'cellular' || net?.saveData === true));
};

/** Ways to pack a picture, the thriftiest first. The newer ones are as sharp with far less data, so they get less of it. */
const PACKING: [type: string, data: number][] = [
  ['video/av1', 0.55],
  ['video/vp9', 0.7],
  ['video/h264', 1],
  ['video/vp8', 1],
];
const packing = (type = '') => PACKING.findIndex(([known]) => known === type.toLowerCase());
/** The thriftiest packing is hard work, which only a quick device can do thirty times a second. */
const quick = (navigator.hardwareConcurrency ?? 4) >= 8 && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) >= 8;
/** Packings that the phone's own video chip does, which costs far less battery and heat than working them out. */
const byChip = new Set<string>();
const handheld = isApp || /Android|iPhone|iPad/.test(navigator.userAgent);
for (const [type] of PACKING) {
  navigator.mediaCapabilities
    ?.encodingInfo({ type: 'webrtc', video: { contentType: type, width: 1280, height: 720, bitrate: 1_500_000, framerate: 30 } })
    .then((can) => can.supported && can.powerEfficient && byChip.add(type))
    .catch(() => undefined);
}
/** A device that can't keep up sends fewer pictures, so that each one stays sharp. */
const PACES = [30, 20, 15];
let pace = 0;
let slowFor = 0;

/** Asks for the best packing that this device can both send and show. Two devices settle on the best one they share. */
function choosePacking(line: RTCRtpTransceiver) {
  try {
    const sends = new Set(RTCRtpSender.getCapabilities('video')?.codecs.map((codec) => `${codec.mimeType} ${codec.sdpFmtpLine}`.toLowerCase()));
    const wanted = (RTCRtpReceiver.getCapabilities('video')?.codecs ?? [])
      // What isn't a packing mends lost pieces, and stays.
      .filter((codec) => packing(codec.mimeType) < 0 || (sends.has(`${codec.mimeType} ${codec.sdpFmtpLine}`.toLowerCase()) && (packing(codec.mimeType) > 0 || byChip.has('video/av1') || (quick && links.size < 3))))
      // On a phone, what its chip does comes first.
      .map((codec, at) => ({ codec, at, rank: packing(codec.mimeType) < 0 ? 2 * PACKING.length : packing(codec.mimeType) + (handheld && byChip.size && !byChip.has(codec.mimeType.toLowerCase()) ? PACKING.length : 0) }))
      .sort((a, b) => a.rank - b.rank || a.at - b.at)
      .map(({ codec }) => codec);
    if (wanted.some((codec) => packing(codec.mimeType) >= 0)) line.setCodecPreferences(wanted);
  } catch {
    // An older browser picks for itself.
  }
}

/**
 * A call starts careful: a small blurry picture that takes twenty seconds to become sharp, even on a fast line.
 * Told to start higher, it is sharp from the first second, and still backs off at once on a slow line.
 */
function startSharp(sdp: string) {
  const lines = sdp.split('\r\n');
  const kinds = new Map<string, boolean>();
  let video = false;
  for (const line of lines) {
    if (line.startsWith('m=')) video = line.startsWith('m=video');
    const kind = video && /^a=rtpmap:(\d+) (?:AV1|VP9|H264|VP8)\//i.exec(line);
    if (kind) kinds.set(kind[1], false);
    const more = video && /^a=fmtp:(\d+) /.exec(line);
    if (more && kinds.has(more[1])) kinds.set(more[1], true);
  }
  const START = 'x-google-start-bitrate=1000';
  return lines
    .flatMap((line) => {
      const kind = /^a=rtpmap:(\d+) /.exec(line);
      if (kind && kinds.get(kind[1]) === false) return [line, `a=fmtp:${kind[1]} ${START}`];
      const more = /^a=fmtp:(\d+) /.exec(line);
      return more && kinds.get(more[1]) ? [`${line};${START}`] : [line];
    })
    .join('\r\n');
}

/** Says nothing while nobody speaks, instead of sending silence. Most of a conversation is listening. */
function restInSilence(sdp: string) {
  const voice = /^a=rtpmap:(\d+) opus\//im.exec(sdp)?.[1];
  if (!voice) return sdp;
  return sdp
    .split('\r\n')
    .map((line) => (line.startsWith(`a=fmtp:${voice} `) && !line.includes('usedtx') ? `${line};usedtx=1` : line))
    .join('\r\n');
}

interface Link {
  id: string;
  pc: RTCPeerConnection;
  /** The side that asked. Only it asks again when the connection breaks. */
  asked: boolean;
  stream: MediaStream;
  audio: RTCRtpSender | null;
  video: RTCRtpSender | null;
  /** Addresses that arrived before the connection knew what to do with them. */
  waiting: RTCIceCandidateInit[];
  ready: boolean;
  /** Asks again while it has not got through. */
  nudge: number;
  mic: boolean;
  camera: boolean;
  /** They want small pictures. */
  saving: boolean;
  state: Peer['state'];
  /** One thing at a time, in the order it arrived. */
  work: Promise<unknown>;
}

/** Who can be heard right now, and whose connection is poor. It changes often, so it is kept apart from the call itself. */
export const voices = createStore<{ me: boolean; loud: Record<string, boolean>; weak: Record<string, boolean> }>({ me: false, loud: {}, weak: {} });

const links = new Map<string, Link>();
let ice: RTCIceServer[] = [];
let microphone: MediaStreamTrack | null = null;
let picture: MediaStreamTrack | null = null;
let giveUp: number | undefined;
let sayTimer: number | undefined;

/** A voice counts for a moment after it was heard, so the light around a face doesn't flicker between words. */
const HEARD_FOR = 700;
const heardAt = new Map<string, number>();
const counted = new Map<string, { lost: number; got: number }>();
let ear: { context: AudioContext; track: MediaStreamTrack; analyser: AnalyserNode; samples: Float32Array } | null = null;
let listening: number | undefined;
let listened = 0;

/** What the call really sends and gets, for whoever wants to look. Null while nobody does. */
export const callDetails = createStore<{ rows: [string, string][] | null }>({ rows: null });
let detailed = false;
let sums: { at: number; up: number; down: number; voice: number } | null = null;
export function showCallDetails(on: boolean) {
  detailed = on;
  sums = null;
  callDetails.set({ rows: on ? [] : null });
  if (on) measure();
}

const sameKeys = (a: Record<string, boolean>, b: Record<string, boolean>) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((key) => b[key]);

/** Looks at each connection now and then: a long way round or many lost pieces make a call choppy. */
async function measure() {
  const weak: Record<string, boolean> = {};
  let busy = false;
  const seen = { up: 0, down: 0, voice: 0, sends: [] as string[], gets: [] as string[], works: '', held: '', way: '', delay: 0, lost: 0, got: 0 };
  await Promise.all(
    [...links.values()].map(async (link) => {
      if (link.state !== 'live') return;
      let lost = 0;
      let got = 0;
      let delay = 0;
      const stats = await link.pc.getStats();
      stats.forEach((report) => {
        if (report.type === 'outbound-rtp' && report.kind === 'video' && report.qualityLimitationReason === 'cpu') busy = true;
        if (detailed) {
          if (report.type === 'transport') {
            seen.up += report.bytesSent ?? 0;
            seen.down += report.bytesReceived ?? 0;
          } else if (report.type === 'outbound-rtp' && report.kind === 'audio') seen.voice += report.bytesSent ?? 0;
          else if (report.type === 'outbound-rtp' && report.kind === 'video' && report.frameWidth) {
            seen.sends.push(`${report.frameWidth}×${report.frameHeight} at ${Math.round(report.framesPerSecond ?? 0)}`);
            seen.works = `${String(stats.get(report.codecId)?.mimeType ?? '').replace('video/', '')}, ${report.powerEfficientEncoder ? 'by the chip' : 'worked out'} (${report.encoderImplementation ?? '?'})`;
            if (report.qualityLimitationReason && report.qualityLimitationReason !== 'none') seen.held = report.qualityLimitationReason === 'cpu' ? 'This device is too busy' : report.qualityLimitationReason === 'bandwidth' ? 'The line is too slow' : String(report.qualityLimitationReason);
          } else if (report.type === 'inbound-rtp' && report.kind === 'video' && report.frameWidth) seen.gets.push(`${report.frameWidth}×${report.frameHeight}`);
          else if (report.type === 'candidate-pair' && report.nominated && report.state === 'succeeded') {
            const types = [stats.get(report.localCandidateId)?.candidateType, stats.get(report.remoteCandidateId)?.candidateType];
            seen.way = types.includes('relay') ? 'Passed on by the server' : 'Straight to each other';
            seen.delay = Math.max(seen.delay, report.currentRoundTripTime ?? 0);
          }
        }
        if (report.type === 'inbound-rtp') {
          lost += report.packetsLost ?? 0;
          got += report.packetsReceived ?? 0;
        } else if (report.type === 'candidate-pair' && report.nominated && report.state === 'succeeded') delay = Math.max(delay, report.currentRoundTripTime ?? 0);
      });
      const before = counted.get(link.id) ?? { lost, got };
      counted.set(link.id, { lost, got });
      const all = lost - before.lost + got - before.got;
      seen.lost += lost - before.lost;
      seen.got += got - before.got;
      if (delay > 0.6 || (all > 20 && (lost - before.lost) / all > 0.08)) weak[link.id] = true;
    })
  ).catch(() => undefined);
  if (calls.get().active && !sameKeys(weak, voices.get().weak)) voices.set({ weak });
  if (detailed && calls.get().active) {
    const now = performance.now();
    const rate = (bytes: number, was: number) => (sums ? `${Math.round(((bytes - was) * 8) / (now - sums.at))} kbps` : '…');
    const up = rate(seen.up, sums?.up ?? 0);
    const down = rate(seen.down, sums?.down ?? 0);
    const hour = sums ? Math.round((((seen.up - sums.up + seen.down - sums.down) / (now - sums.at)) * 3600) / 1000) : 0;
    const rows: [string, string][] = [
      ['Sending', up],
      ['Getting', down],
      ['An hour like this', sums ? `${hour} MB` : '…'],
      ['Voice', rate(seen.voice, sums?.voice ?? 0)],
    ];
    if (seen.sends.length) rows.push(['My picture', [...new Set(seen.sends)].join(', ')], ['Packed as', seen.works]);
    if (seen.gets.length) rows.push(['Their picture', [...new Set(seen.gets)].join(', ')]);
    if (seen.held) rows.push(['Held back by', seen.held]);
    if (pace) rows.push(['Slowed to', `${PACES[pace]} pictures a second`]);
    rows.push(['Less data', saving() ? 'On' : [...links.values()].some((link) => link.saving) ? 'On for them' : 'Off'], ['Way', seen.way || '…'], ['Delay', `${Math.round(seen.delay * 1000)} ms`], ['Lost', seen.got + seen.lost ? `${((seen.lost / (seen.got + seen.lost)) * 100).toFixed(1)}%` : '0%']);
    sums = { at: now, up: seen.up, down: seen.down, voice: seen.voice };
    callDetails.set({ rows });
  }
  // Too much work for this device, three looks in a row.
  slowFor = busy ? slowFor + 1 : 0;
  if (slowFor >= 3 && pace < PACES.length - 1) {
    pace++;
    slowFor = 0;
    limitPicture();
  }
}

function listenOnce() {
  const now = Date.now();
  if (ear) {
    ear.analyser.getFloatTimeDomainData(ear.samples);
    if (ear.samples.some((sample) => Math.abs(sample) > 0.06)) heardAt.set('', now);
  }
  const loud: Record<string, boolean> = {};
  for (const link of links.values()) {
    const level = link.pc.getReceivers().find((receiver) => receiver.track.kind === 'audio')?.getSynchronizationSources()[0]?.audioLevel ?? 0;
    if (level > 0.02 && link.mic) heardAt.set(link.id, now);
    if (now - (heardAt.get(link.id) ?? 0) < HEARD_FOR) loud[link.id] = true;
  }
  const me = now - (heardAt.get('') ?? 0) < HEARD_FOR;
  const before = voices.get();
  if (me !== before.me || !sameKeys(loud, before.loud)) voices.set({ me, loud });
  if (++listened % 10 === 0) measure();
}

function stopListening() {
  clearInterval(listening);
  ear?.track.stop();
  ear?.context.close().catch(() => undefined);
  ear = null;
  heardAt.clear();
  counted.clear();
  voices.set({ me: false, loud: {}, weak: {} });
}

/** Starts to notice who is talking. My own voice too, also while muted, to remind me that nobody hears it. */
function listen() {
  stopListening();
  try {
    if (microphone) {
      const context = new AudioContext();
      const track = microphone.clone();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(new MediaStream([track])).connect(analyser);
      context.resume().catch(() => undefined);
      ear = { context, track, analyser, samples: new Float32Array(analyser.fftSize) };
    }
  } catch {
    ear = null;
  }
  listening = window.setInterval(listenOnce, 200);
}

const myId = () => session.get().user?.id ?? '';
const nameOf = (chat: string) => contactIn(live.get(), chat).displayName.split(' ')[0];

function change(part: Partial<ActiveCall>) {
  const { active } = calls.get();
  if (active) calls.set({ active: { ...active, ...part } });
}
const show = () => change({ peers: [...links.values()].map(({ id, stream, mic, camera: on, state }) => ({ id, stream, mic, camera: on, state })) });

function say(words: string) {
  calls.set({ said: words });
  clearTimeout(sayTimer);
  if (words) sayTimer = window.setTimeout(() => calls.set({ said: '' }), 4000);
}

/** The app keeps the phone awake and the microphone open while the call lasts. */
const phone = (begin: boolean, video = false) => {
  if (isApp) import('../phone/calling').then(({ beginCall, endCall }) => (begin ? beginCall(video, !!calls.get().active?.loud) : endCall())).catch(() => undefined);
};

/** Out loud, or held to the ear. Headphones win until the button is pressed. */
function speak(loud: boolean, pressed = false) {
  change({ loud });
  if (isApp) import('../phone/calling').then(({ useSpeaker }) => useSpeaker(loud, pressed)).catch(() => undefined);
}
export const toggleSpeaker = () => {
  const { active } = calls.get();
  if (active) speak(!active.loud, true);
};

/** Keeps the list of calls, and what follows from it, in step. */
function setKnown(known: Record<string, CallInfo>) {
  const me = myId();
  const { active } = calls.get();
  const blocked = (chat: string) => !!live.get().chats?.[chat]?.blocked;
  const incoming = active ? null : (Object.values(known).find((call) => call.ringing.includes(me) && !blocked(call.chat)) ?? null);
  const before = calls.get().incoming;
  calls.set({ known, incoming: incoming && before?.id === incoming.id ? before : incoming });
  ring();
}

function ring() {
  const { active, incoming } = calls.get();
  const chat = incoming && live.get().chats?.[incoming.chat];
  // A closed or hidden app rings with the phone's own notification.
  const phoneRings = isApp && document.visibilityState !== 'visible' && push.get().on;
  setRinging(active?.state === 'ringing' ? 'out' : incoming && !chat?.muted && !phoneRings ? 'in' : null);
}
document.addEventListener('visibilitychange', ring);

const signal = (to: string, data: Record<string, unknown>) => {
  const { active } = calls.get();
  if (active) tellCall({ type: 'call-signal', id: active.id, to, data });
};
const tellState = (to?: string) => {
  const { active } = calls.get();
  if (!active) return;
  for (const id of to ? [to] : links.keys()) signal(id, { state: { mic: active.mic, camera: active.camera, saving: saving() } });
};

function limitPicture() {
  const mine = saving();
  for (const { video, saving: theirs } of links.values()) {
    if (!video) continue;
    const wanted = (mine || theirs ? smallPictureFor : pictureFor)(links.size);
    const settings = video.getParameters();
    if (!settings.encodings?.length) continue;
    const [, data = 1] = PACKING[packing(settings.codecs?.[0]?.mimeType)] ?? [];
    Object.assign(settings.encodings[0], wanted, { maxBitrate: Math.round(wanted.maxBitrate * data), maxFramerate: Math.min(wanted.maxFramerate, PACES[pace]) });
    // When the line gets worse, a little of both goes: sharpness and flow.
    settings.degradationPreference = 'balanced';
    video.setParameters(settings).catch(() => undefined);
  }
}

function drop(id: string) {
  const link = links.get(id);
  if (!link) return;
  links.delete(id);
  clearInterval(link.nudge);
  link.pc.onicecandidate = link.pc.ontrack = link.pc.onconnectionstatechange = null;
  link.pc.close();
}

function connectTo(id: string, asked: boolean) {
  drop(id);
  const pc = new RTCPeerConnection({ iceServers: ice });
  const link: Link = { id, pc, asked, stream: new MediaStream(), audio: null, video: null, waiting: [], ready: false, nudge: 0, mic: true, camera: false, saving: false, state: 'joining', work: Promise.resolve() };
  links.set(id, link);
  // An offer or its answer can get lost on the way, and then nothing would ever happen. So it is asked for again.
  link.nudge = window.setInterval(() => (pc.connectionState === 'failed' || (asked && pc.signalingState === 'have-local-offer')) && mend(link), 10_000);
  pc.onicecandidate = ({ candidate }) => candidate && signal(id, { candidate: candidate.toJSON() });
  pc.ontrack = ({ track }) => {
    link.stream.addTrack(track);
    show();
  };
  pc.onconnectionstatechange = () => {
    if (links.get(id) !== link) return;
    const state = pc.connectionState;
    if (state === 'connected') {
      link.state = 'live';
      const { active } = calls.get();
      if (active) change({ state: 'live', liveAt: active.liveAt ?? Date.now() });
      tellState(id);
      limitPicture();
    } else if (state === 'disconnected' || state === 'failed') {
      link.state = 'lost';
      if (state === 'failed') mend(link);
    }
    show();
  };
  if (asked) {
    // Both lines are always there, so the camera can come on later without asking again.
    link.audio = pc.addTransceiver(microphone ?? 'audio', { direction: 'sendrecv' }).sender;
    const line = pc.addTransceiver(picture ?? 'video', { direction: 'sendrecv' });
    link.video = line.sender;
    choosePacking(line);
  }
  show();
  return link;
}

const queue = (link: Link, work: () => Promise<unknown>) => {
  link.work = link.work.then(() => (links.get(link.id) === link ? work() : undefined)).catch((error) => console.warn('A call connection went wrong:', error));
};

const ask = (link: Link, again = false) =>
  queue(link, async () => {
    if (again) link.pc.restartIce();
    await link.pc.setLocalDescription(await link.pc.createOffer());
    signal(link.id, { offer: link.pc.localDescription?.sdp, fresh: !again });
  });

/** Finds a new way through, after the network changed. */
function mend(link: Link) {
  if (link.asked) ask(link, true);
  else signal(link.id, { mend: true });
}

/** Only between two: a room full shares the line, and each picture is small anyway. */
const sharp = (sdp: string) => restInSilence(links.size < 2 ? startSharp(sdp) : sdp);

async function flush(link: Link) {
  link.ready = true;
  for (const candidate of link.waiting.splice(0)) await link.pc.addIceCandidate(candidate).catch(() => undefined);
}

function hear(from: string, data: Record<string, unknown>) {
  if (typeof data.offer === 'string') {
    const sdp = data.offer;
    const link = data.fresh || !links.has(from) ? connectTo(from, false) : links.get(from)!;
    queue(link, async () => {
      await link.pc.setRemoteDescription({ type: 'offer', sdp: sharp(sdp) });
      if (!link.audio) {
        for (const line of link.pc.getTransceivers()) {
          const sound = line.receiver.track.kind === 'audio';
          line.direction = 'sendrecv';
          await line.sender.replaceTrack(sound ? microphone : picture);
          if (sound) link.audio = line.sender;
          else {
            link.video = line.sender;
            choosePacking(line);
          }
        }
      }
      await link.pc.setLocalDescription(await link.pc.createAnswer());
      signal(from, { answer: link.pc.localDescription?.sdp });
      await flush(link);
    });
    return;
  }
  const link = links.get(from);
  if (!link) return;
  if (typeof data.answer === 'string') {
    const sdp = data.answer;
    queue(link, async () => {
      await link.pc.setRemoteDescription({ type: 'answer', sdp: sharp(sdp) });
      await flush(link);
    });
  } else if (data.candidate && typeof data.candidate === 'object') {
    const candidate = data.candidate as RTCIceCandidateInit;
    if (link.ready) link.pc.addIceCandidate(candidate).catch(() => undefined);
    else link.waiting.push(candidate);
  } else if (data.state && typeof data.state === 'object') {
    const { mic, camera: on, saving: small } = data.state as { mic?: unknown; camera?: unknown; saving?: unknown };
    link.mic = mic !== false;
    link.camera = on === true;
    if (link.saving !== (small === true)) {
      link.saving = small === true;
      limitPicture();
    }
    show();
  } else if (data.mend && link.asked) ask(link, true);
}

const WHY: Partial<Record<CallOver, (name: string) => string>> = {
  declined: (name) => `${name} can’t talk right now`,
  missed: () => 'No answer',
  busy: (name) => `${name} is on another call`,
  unavailable: (name) => `You can’t call ${name} right now`,
  full: () => 'That call is full',
  elsewhere: () => 'You’re on a call on another device',
};

/** Wi-Fi came or went, or the setting changed: everyone hears which size is wanted now. */
function resize() {
  tellState();
  limitPicture();
}
net?.addEventListener?.('change', resize);
export function setCallSaver(when: Saver) {
  write('hike-call-saver', when);
  callSaver.set({ when });
  resize();
}

/** Lets go of the camera, the microphone and everyone in the call. */
function finish(words = '') {
  const { active } = calls.get();
  if (!active) return;
  clearTimeout(giveUp);
  if (detailed) showCallDetails(false);
  [...links.keys()].forEach(drop);
  stopListening();
  microphone?.stop();
  picture?.stop();
  microphone = picture = null;
  calls.set({ active: null });
  setKnown(calls.get().known);
  phone(false);
  if (active.state !== 'starting') play('hangup');
  say(words);
}

function forget(id: string) {
  const known = { ...calls.get().known };
  delete known[id];
  setKnown(known);
}

function handle(event: CallEvent) {
  const { active, known } = calls.get();
  switch (event.type) {
    case 'signed-out':
      finish();
      calls.set({ known: {}, incoming: null, said: '' });
      setRinging(null);
      break;
    case 'calls': {
      const list = Object.fromEntries(event.calls.map((call) => [call.id, call]));
      setKnown(list);
      if (!active || active.state === 'starting') break;
      // The connection was gone for a moment. The call may still be there.
      if (list[active.id]) tellCall({ type: 'call-join', id: active.id });
      else finish();
      break;
    }
    case 'call': {
      const { call } = event;
      setKnown({ ...known, [call.id]: call });
      if (active?.id !== call.id) break;
      // Someone who was rung while we talked didn't come.
      const stayedAway = (known[call.id]?.ringing ?? []).filter((id) => id !== myId() && !call.ringing.includes(id) && !call.people.includes(id));
      if (stayedAway.length && active.liveAt && call.people.length > 1) say(`${stayedAway.map(nameOf).join(', ')} didn’t join`);
      [...links.keys()].filter((id) => !call.people.includes(id)).forEach(drop);
      // Alone again, in a group that others may still join.
      const alone = call.people.length < 2;
      change({ state: alone ? 'ringing' : active.state === 'ringing' ? 'joining' : active.state });
      show();
      limitPicture();
      ring();
      break;
    }
    case 'call-joined': {
      if (active?.id !== event.id) {
        tellCall({ type: 'call-leave', id: event.id });
        break;
      }
      clearTimeout(giveUp);
      ice = event.ice;
      [...links.keys()].filter((id) => !event.people.includes(id)).forEach(drop);
      for (const id of event.people) {
        const link = links.get(id);
        if (!link) ask(connectTo(id, true));
        else if (link.pc.connectionState !== 'connected') mend(link);
      }
      if (active.state !== 'live') change({ state: event.people.length ? 'joining' : 'ringing' });
      show();
      phone(true, active.video);
      ring();
      break;
    }
    case 'call-signal':
      if (active?.id === event.id) hear(event.from, event.data);
      break;
    case 'call-added':
      if (active?.id === event.id && event.busy.length) say(`${event.busy.map(nameOf).join(', ')} ${event.busy.length > 1 ? 'are' : 'is'} on another call`);
      break;
    case 'call-over':
      forget(event.id);
      if (active?.id !== event.id) break;
      // We rang each other in the same moment, or the group was already talking.
      if (event.reason === 'ongoing' && event.join && tellCall({ type: 'call-join', id: event.join })) change({ id: event.join, state: 'joining' });
      else finish(live.get().chats?.[active.chat]?.group && ['declined', 'missed', 'busy'].includes(event.reason) ? 'Nobody joined' : (WHY[event.reason]?.(nameOf(active.chat)) ?? ''));
      break;
  }
}
onCallEvent(handle);

async function openDevices(video: boolean) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('No microphone here');
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: MICROPHONE, video: video && camera(true) });
  } catch (error) {
    if (!video) throw error;
    // No camera, or it wasn't allowed. Talking still works.
    return navigator.mediaDevices.getUserMedia({ audio: MICROPHONE });
  }
}

async function begin(call: Pick<ActiveCall, 'id' | 'chat' | 'video'>, state: ActiveCall['state'], first: () => boolean) {
  if (calls.get().active) return;
  calls.set({ active: { ...call, state: 'starting', liveAt: null, mic: true, camera: false, front: true, local: null, turning: false, peers: [], small: false, loud: call.video }, said: '' });
  pace = slowFor = 0;
  setKnown(calls.get().known);
  let stream: MediaStream;
  try {
    stream = await openDevices(call.video);
  } catch {
    return finish('Hike can’t use your microphone. Allow it in your settings, then try again.');
  }
  // Hung up while the phone was still asking for permission.
  if (calls.get().active?.id !== call.id) return stream.getTracks().forEach((track) => track.stop());
  [microphone = null] = stream.getAudioTracks();
  [picture = null] = stream.getVideoTracks();
  change({ camera: !!picture, local: picture ? new MediaStream([picture]) : null, state });
  listen();
  if (!first()) return finish('You’re offline. Try again in a moment.');
  giveUp = window.setTimeout(() => finish('That call didn’t go through. Try again.'), 12_000);
  ring();
}

/** Calls a person or a group. If the group is talking already, this joins them. */
export function startCall(chat: string, video: boolean) {
  const ongoing = Object.values(calls.get().known).find((call) => call.chat === chat);
  if (ongoing) return joinCall(ongoing.id);
  const id = crypto.randomUUID();
  return begin({ id, chat, video }, 'ringing', () => tellCall({ type: 'call-start', id, to: chat, video }));
}

/** Answers a ringing call, or steps into one that is going on. */
export function joinCall(id: string) {
  const call = calls.get().known[id];
  if (!call) return Promise.resolve();
  return begin({ id, chat: call.chat, video: call.video }, 'joining', () => tellCall({ type: 'call-join', id: calls.get().active?.id ?? id }));
}

export function declineCall(id: string) {
  tellCall({ type: 'call-leave', id });
  const call = calls.get().known[id];
  // Stops ringing at once. A group's call stays, to join later.
  if (call) setKnown({ ...calls.get().known, [id]: { ...call, ringing: call.ringing.filter((person) => person !== myId()) } });
}

export function hangUp() {
  const { active } = calls.get();
  if (!active) return;
  tellCall({ type: 'call-leave', id: active.id });
  if (active.state === 'ringing' || links.size < 2) forget(active.id);
  finish();
}

export const showCall = (small: boolean) => change({ small });

/** As many as can see and hear each other at once. The server has the last word. */
export const MOST_IN_CALL = 8;

/** Rings more people into the call I'm in. */
export function addToCall(people: string[]) {
  const { active } = calls.get();
  if (active && people.length) tellCall({ type: 'call-add', id: active.id, people });
}

export function toggleMic() {
  const { active } = calls.get();
  if (!active || !microphone) return;
  microphone.enabled = !active.mic;
  change({ mic: !active.mic });
  tellState();
}

async function openCamera(front: boolean) {
  const old = picture;
  // A phone can't have both of its cameras open.
  old?.stop();
  const [track] = (await navigator.mediaDevices.getUserMedia({ video: camera(front) })).getVideoTracks();
  if (!calls.get().active) return track.stop();
  picture = track;
  await Promise.all([...links.values()].map(({ video }) => video?.replaceTrack(track)));
  change({ camera: true, front, local: new MediaStream([track]), turning: false });
  limitPicture();
}

export async function toggleCamera() {
  const { active } = calls.get();
  if (!active || active.state === 'starting' || active.turning) return;
  if (active.camera) {
    picture?.stop();
    picture = null;
    change({ camera: false, local: null });
    await Promise.all([...links.values()].map(({ video }) => video?.replaceTrack(null)));
  } else {
    // The button answers at once. The picture follows when the camera is open.
    change({ camera: true, turning: true });
    try {
      await openCamera(active.front);
    } catch {
      change({ camera: false, turning: false });
      return say('Hike can’t use your camera. Allow it in your settings, then try again.');
    }
    phone(true, true);
    // A phone that shows a picture is held in front of the face.
    if (!calls.get().active?.loud) speak(true);
  }
  tellState();
}

/** Front to back, and back again. */
export async function flipCamera() {
  const { active } = calls.get();
  if (!active?.camera || active.turning) return;
  change({ turning: true });
  try {
    await openCamera(!active.front);
  } catch {
    // Only one camera: back to the one that worked.
    await openCamera(active.front).catch(() => change({ camera: false, local: null }));
    tellState();
  }
  change({ turning: false });
}

// Closing the page ends my part at once, instead of when the server notices.
window.addEventListener('pagehide', () => {
  const { active } = calls.get();
  if (active) tellCall({ type: 'call-leave', id: active.id });
});
