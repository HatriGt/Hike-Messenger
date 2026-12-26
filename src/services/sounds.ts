import tone from '../media/tones/NotificationTone.mp3';

export type Sound = 'alert' | 'received' | 'sent' | 'nudge';

let audio: AudioContext | null = null;
let alertTone: AudioBuffer | null = null;
let off = false;
const lastPlayed: Partial<Record<Sound, number>> = {};

export const setSoundsOff = (value: boolean) => {
  off = value;
};

/**
 * Browsers keep a page silent until someone touches it, and iPhones go silent again after a call or a while in the
 * background. So every tap or key press makes sure that sound is on.
 */
function unlock() {
  if (!audio) {
    audio = new AudioContext();
    const context = audio;
    fetch(tone)
      .then((response) => response.arrayBuffer())
      .then((bytes) => context.decodeAudioData(bytes))
      .then((buffer) => {
        alertTone = buffer;
      })
      .catch((e) => console.warn('Could not load the message tone:', e));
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

function start(context: AudioContext, sound: Sound) {
  if (sound === 'sent') note(context, 0, 0.1, 700, 1300, 0.3);
  else if (sound === 'nudge') {
    // A bright double knock. Phone speakers hardly play anything below 500 Hz.
    note(context, 0, 0.13, 1500, 750, 0.7, 'triangle');
    note(context, 0.13, 0.2, 1900, 850, 0.7, 'triangle');
  } else if (sound === 'alert' && alertTone) {
    const source = new AudioBufferSourceNode(context, { buffer: alertTone });
    source.connect(context.destination);
    source.start();
  } else {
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
