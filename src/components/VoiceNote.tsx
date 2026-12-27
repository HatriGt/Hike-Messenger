import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { fileSrc, formatLength, uploads } from '../services/files';
import type { SentFile } from '../types';
import { Sending } from './Attachment';

const SPEEDS = [1, 1.5, 2];
/** Only one voice at a time. */
let speaking: HTMLAudioElement | null = null;

/** A voice message: its loudness as bars, which fill up while it plays. Tapping or dragging along them jumps there. */
const VoiceNote: React.FC<{ file: SentFile; wave: string }> = ({ file, wave }) => {
  const part = uploads.use((state) => state[file.id]);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);
  const length = file.seconds || 1;
  const bars = [...(wave || '8'.repeat(44))].map((level) => parseInt(level, 16) / 15);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const follow = () => {
      setAt(audioRef.current?.currentTime ?? 0);
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) return audio.pause();
    if (speaking !== audio) speaking?.pause();
    speaking = audio;
    setFailed(false);
    audio.playbackRate = speed;
    audio.play().catch((error) => error.name !== 'AbortError' && setFailed(true));
  };
  const seek = (to: number) => {
    const next = Math.min(length, Math.max(0, to));
    if (audioRef.current) audioRef.current.currentTime = next;
    setAt(next);
  };
  const point = (e: React.PointerEvent<HTMLElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    seek(((e.clientX - left) / width) * length);
  };
  const started = playing || at > 0;

  return (
    <span className="flex w-[15.5rem] max-w-full items-center gap-2.5 py-1">
      <audio
        ref={audioRef}
        src={part === undefined ? fileSrc(file.id) : undefined}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setAt(0)}
        onError={() => started && setFailed(true)}
      />
      {part === undefined ? (
        <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : `Play voice message, ${formatLength(length)}`} className="voice-button flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition duration-200 ease-out-expo active:scale-90">
          {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="translate-x-px" />}
        </button>
      ) : (
        <Sending id={file.id} part={part} />
      )}
      <span className="min-w-0 flex-1">
        <span
          role="slider"
          tabIndex={0}
          aria-label="Position"
          aria-valuemin={0}
          aria-valuemax={length}
          aria-valuenow={Math.round(at)}
          aria-valuetext={formatLength(Math.round(at))}
          onKeyDown={(e) => {
            const step = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
            if (step) seek(at + step);
          }}
          onPointerDown={(e) => {
            // Not the start of a swipe that answers the message.
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            point(e);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && point(e)}
          className="flex h-8 cursor-pointer touch-none items-center gap-[2px] rounded"
        >
          {bars.map((level, i) => (
            <span key={i} className={`min-w-0 flex-1 rounded-full bg-current transition-opacity duration-150 ${i / bars.length < at / length ? '' : 'opacity-35'}`} style={{ height: `${14 + level * 86}%` }} />
          ))}
        </span>
        <span className="block text-xs tabular-nums opacity-80">{failed ? 'Didn’t load. Try again.' : formatLength(started ? Math.floor(at) : length)}</span>
      </span>
      {started && (
        <button
          type="button"
          onClick={() => {
            const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
            setSpeed(next);
            if (audioRef.current) audioRef.current.playbackRate = next;
          }}
          aria-label={`Speed ${speed}×`}
          className="voice-button pop-in h-7 min-w-10 shrink-0 rounded-full px-1.5 text-xs font-semibold tabular-nums"
        >
          {speed}×
        </button>
      )}
    </span>
  );
};

export default VoiceNote;
