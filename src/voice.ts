import { useCallback, useEffect, useRef, useState } from 'react';
import { isApp } from './phone/is';

/** Bars in a voice message. */
const BARS = 44;
const EVERY = 80;
export const LONGEST = 15 * 60;

export interface Recording {
  data: Blob;
  seconds: number;
  /** How loud it was, bar by bar, from 0 to f. */
  wave: string;
}

/** iPhones only play the first kind, and everything else plays it too. */
const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'];
export const canRecord = () => 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia;

/** Squeezes any number of loudness readings into the bars of a message, with the loudest one at the top. */
export function toWave(levels: number[]) {
  const most = Math.max(...levels, 0.02);
  return Array.from({ length: BARS }, (_, i) => {
    const from = Math.floor((i * levels.length) / BARS);
    const part = levels.slice(from, Math.max(from + 1, Math.floor(((i + 1) * levels.length) / BARS)));
    return Math.round((Math.max(0, ...part) / most) * 15).toString(16);
  }).join('');
}

interface Session {
  recorder: MediaRecorder;
  stream: MediaStream;
  context: AudioContext;
  timer: number;
  pieces: Blob[];
  startedAt: number;
}

/** Records from the microphone. `levels` has one reading for every moment so far. */
export function useRecorder(onError: (message: string) => void) {
  const [levels, setLevels] = useState<number[] | null>(null);
  const [seconds, setSeconds] = useState(0);
  const session = useRef<Session | null>(null);
  const all = useRef<number[]>([]);
  /** Goes up whenever recording starts or stops, so that a late answer about the microphone is ignored. */
  const turn = useRef(0);

  const end = useCallback(() => {
    turn.current++;
    const now = session.current;
    session.current = null;
    // A microphone that is still being asked for is no longer wanted.
    turn.current++;
    setLevels(null);
    if (!now) return null;
    clearInterval(now.timer);
    return now;
  }, []);
  const release = (now: Session) => {
    now.stream.getTracks().forEach((track) => track.stop());
    now.context.close().catch(() => undefined);
  };

  const start = useCallback(async () => {
    if (session.current) return;
    const mine = ++turn.current;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (error) {
      if (mine === turn.current) onError((error as Error).name === 'NotAllowedError' ? `Allow the microphone ${isApp ? 'for Hike in your phone’s settings' : 'for this site in your browser'} to send voice messages.` : 'No microphone was found.');
      return;
    }
    if (mine !== turn.current) return stream.getTracks().forEach((track) => track.stop());
    const context = new AudioContext();
    const meter = new AnalyserNode(context, { fftSize: 1024 });
    context.createMediaStreamSource(stream).connect(meter);
    const sample = new Float32Array(meter.fftSize);
    const type = TYPES.find((kind) => MediaRecorder.isTypeSupported(kind));
    const recorder = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 40_000 });
    const pieces: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && pieces.push(e.data);
    recorder.start(1000);
    all.current = [];
    setSeconds(0);
    setLevels([]);
    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      meter.getFloatTimeDomainData(sample);
      all.current.push(Math.sqrt(sample.reduce((sum, value) => sum + value * value, 0) / sample.length));
      setLevels(all.current.slice(-120));
      setSeconds(Math.floor((performance.now() - startedAt) / 1000));
    }, EVERY);
    session.current = { recorder, stream, context, timer, pieces, startedAt };
  }, [onError]);

  const cancel = useCallback(() => {
    const now = end();
    if (!now) return;
    now.recorder.stop();
    release(now);
  }, [end]);

  /** Null when it was too short to have been meant. */
  const finish = useCallback(async (): Promise<Recording | null> => {
    const now = end();
    if (!now) return null;
    const length = (performance.now() - now.startedAt) / 1000;
    await new Promise<void>((done) => {
      now.recorder.onstop = () => done();
      now.recorder.stop();
    });
    release(now);
    const data = new Blob(now.pieces, { type: now.recorder.mimeType.split(';')[0] });
    if (length < 0.7 || !data.size) return null;
    return { data, seconds: Math.max(1, Math.round(length)), wave: toWave(all.current) };
  }, [end]);

  // Leaving the chat lets go of the microphone.
  useEffect(() => cancel, [cancel]);
  return { levels, seconds, start, cancel, finish };
}
