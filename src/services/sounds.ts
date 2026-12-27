import { read, write } from '../storage';
import { createStore } from './store';

/** In the order they are offered. Android rings with the same files, so a name here is also the name of its file. */
export const TONES = { hike: 'Hike', marimba: 'Marimba', bell: 'Bell', droplet: 'Droplet', whistle: 'Whistle', harp: 'Harp', arcade: 'Arcade' };
export type Tone = keyof typeof TONES;
const files = import.meta.glob<string>('../media/tones/raw/*.mp3', { eager: true, query: '?url', import: 'default' });

const saved = read('hike-tone');
/** The sound for new messages on this device. */
export const tone = createStore<{ name: Tone }>({ name: saved && saved in TONES ? (saved as Tone) : 'hike' });

export type Sound = 'alert' | 'received' | 'sent' | 'nudge' | 'hangup';

let audio: AudioContext | null = null;
const loaded: Partial<Record<Tone | 'ring', AudioBuffer>> = {};
let off = false;
const lastPlayed: Partial<Record<Sound, number>> = {};

export const setSoundsOff = (value: boolean) => {
  off = value;
  // A call that is ringing right now falls silent, or is heard again.
  const wanted = ringKind;
  ringKind = null;
  stopRing();
  setRinging(wanted);
};

async function load(context: AudioContext, name: Tone | 'ring') {
  const response = await fetch(files[`../media/tones/raw/${name}.mp3`]);
  return (loaded[name] ??= await context.decodeAudioData(await response.arrayBuffer()));
}

/**
 * Browsers keep a page silent until someone touches it, and iPhones go silent again after a call or a while in the
 * background. So every tap or key press makes sure that sound is on.
 */
function unlock() {
  if (!audio) {
    audio = new AudioContext();
    load(audio, tone.get().name).catch((e) => console.warn('Could not load the message tone:', e));
    // A call that began before the first tap can be heard from now on.
    const wanted = ringKind;
    ringKind = null;
    setRinging(wanted);
  }
  if (audio.state !== 'running') audio.resume().catch((e) => console.warn('Sound is blocked:', e));
}

/** Call once when the app starts. */
export function listenForTouch() {
  if (!('AudioContext' in window)) return;
  // An iPhone only counts the end of a tap.
  for (const event of ['pointerdown', 'touchend', 'click', 'keydown']) window.addEventListener(event, unlock, { capture: true, passive: true });
}

/** One short note that slides from one pitch to another. */
function note(context: AudioContext, wait: number, length: number, from: number, to: number, volume: number, type: OscillatorType = 'sine') {
  const start = context.currentTime + wait;
  const oscillator = new OscillatorNode(context, { type, frequency: from });
  const gain = new GainNode(context, { gain: 0 });
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

let ringing: AudioBufferSourceNode | null = null;
function ring(context: AudioContext, buffer: AudioBuffer) {
  ringing?.stop();
  ringing = new AudioBufferSourceNode(context, { buffer });
  ringing.connect(context.destination);
  ringing.start();
}

/** Picks the sound for new messages, and lets you hear it. */
export async function chooseTone(name: Tone) {
  write('hike-tone', name);
  tone.set({ name });
  if (!audio) return;
  try {
    const buffer = loaded[name] ?? (await load(audio, name));
    // Another one may have been picked in the meantime.
    if (tone.get().name === name) ring(audio, buffer);
  } catch (e) {
    console.warn('Could not load the message tone:', e);
  }
}

export type Ringing = 'in' | 'out' | null;
let ringKind: Ringing = null;
let stopRing = () => {};
/** Rings for as long as someone is calling, or purrs while my own call waits for an answer. */
export function setRinging(kind: Ringing) {
  if (kind === ringKind) return;
  ringKind = kind;
  stopRing();
  stopRing = () => {};
  const context = audio;
  if (!kind || off || !context) return;
  if (context.state !== 'running') context.resume().catch(() => undefined);
  if (kind === 'out') {
    const purr = () => {
      note(context, 0, 1.1, 440, 440, 0.1);
      note(context, 0, 1.1, 480, 480, 0.1);
    };
    purr();
    const timer = setInterval(purr, 3000);
    stopRing = () => clearInterval(timer);
    return;
  }
  let source: AudioBufferSourceNode | null = null;
  let over = false;
  stopRing = () => {
    over = true;
    source?.stop();
  };
  load(context, 'ring')
    .then((buffer) => {
      if (over) return;
      source = new AudioBufferSourceNode(context, { buffer, loop: true });
      source.connect(context.destination);
      source.start();
    })
    .catch((e) => console.warn('Could not load the ring:', e));
}

function start(context: AudioContext, sound: Sound) {
  const alertTone = loaded[tone.get().name];
  if (sound === 'sent') note(context, 0, 0.1, 700, 1300, 0.3);
  else if (sound === 'hangup') {
    note(context, 0, 0.16, 520, 500, 0.3);
    note(context, 0.17, 0.26, 390, 370, 0.3);
  }
  else if (sound === 'nudge') {
    // A bright double knock. Phone speakers hardly play anything below 500 Hz.
    note(context, 0, 0.13, 1500, 750, 0.7, 'triangle');
    note(context, 0.13, 0.2, 1900, 850, 0.7, 'triangle');
  } else if (sound === 'alert' && alertTone) ring(context, alertTone);
  else {
    note(context, 0, 0.1, 700, 740, 0.35);
    note(context, 0.09, 0.16, 1040, 1050, 0.35);
  }
}

/** Plays a sound now or not at all. A late one would only confuse. */
export function play(sound: Sound) {
  const context = audio;
  const now = performance.now();
  // A pile of messages that arrive together rings once.
  if (off || !context || now - (lastPlayed[sound] ?? -Infinity) < 150) return;
  lastPlayed[sound] = now;
  if (context.state === 'running') return start(context, sound);
  context
    .resume()
    .then(() => performance.now() - now < 1000 && start(context, sound))
    .catch(() => undefined);
}
