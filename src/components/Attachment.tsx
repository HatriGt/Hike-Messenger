import React, { useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { cancelUpload, endingOf, filePreview, fileSrc, formatLength, formatSize, uploads } from '../services/files';
import { mapLink, readPlace } from '../place';
import type { SentFile } from '../types';
import Download from './Download';
import FullScreen, { type Screen } from './FullScreen';
import MapView from './MapView';
import PhotoViewer from './PhotoViewer';

/** Fills up while a file goes out. Tapping it stops that. */
export const Sending: React.FC<{ id: string; part: number }> = ({ id, part }) => (
  <button type="button" onClick={() => cancelUpload(id)} aria-label={`Stop sending, ${Math.round(part * 100)}% done`} className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/55 text-white">
    <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
      <circle cx="22" cy="22" r="18.5" opacity=".28" />
      <circle cx="22" cy="22" r="18.5" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - Math.max(4, part * 100)} className="transition-[stroke-dashoffset] duration-500 ease-out" />
    </svg>
    <X size={18} />
  </button>
);

const VideoScreen: React.FC<{ file: SentFile; onClose: () => void }> = ({ file, onClose }) => {
  const screen = useRef<Screen>(null);
  return (
    <FullScreen ref={screen} label="Video" wide onClose={onClose}>
      <video src={fileSrc(file.id)} poster={filePreview(file.id)} controls autoPlay playsInline className="h-full w-full object-contain" />
      <button type="button" onClick={() => screen.current?.close()} aria-label="Close video" className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex h-11 w-11 items-center justify-center rounded-full bg-black/45 transition duration-200 active:scale-90">
        <X size={22} />
      </button>
    </FullScreen>
  );
};

/** A photo, or a video's first moment. Takes up its final space from the start. */
export const Picture: React.FC<{ file: SentFile; video: boolean; children?: React.ReactNode }> = ({ file, video, children }) => {
  const part = uploads.use((state) => state[file.id]);
  const [viewing, setViewing] = useState<HTMLImageElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const ratio = Math.min(1.9, Math.max(0.68, (file.width ?? 1) / (file.height ?? 1)));
  return (
    <span className="relative block max-w-full overflow-hidden rounded-[1.05rem] bg-black/10" style={{ width: `${Math.min(17, 20 * ratio)}rem`, aspectRatio: ratio }}>
      <button type="button" onClick={() => (video ? setPlaying(true) : setViewing(imageRef.current))} aria-label={video ? 'Play video' : 'Open photo'} className="absolute inset-0 outline-offset-[-4px]">
        <img ref={imageRef} src={filePreview(file.id)} alt="" decoding="async" draggable={false} className="h-full w-full object-cover" />
        {video && part === undefined && (
          <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white">
            <Play size={26} fill="currentColor" className="translate-x-0.5" />
          </span>
        )}
        {video && !!file.seconds && <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium tabular-nums text-white">{formatLength(file.seconds)}</span>}
      </button>
      {part !== undefined && (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <Sending id={file.id} part={part} />
        </span>
      )}
      {children && <span className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-end bg-gradient-to-t from-black/50 to-transparent px-2.5 pb-1.5 pt-6">{children}</span>}
      {viewing && <PhotoViewer from={viewing} src={fileSrc(file.id)} name={file.name} alt="Photo" onClose={() => setViewing(null)} />}
      {playing && <VideoScreen file={file} onClose={() => setPlaying(false)} />}
    </span>
  );
};

/** A small square of a photo or video, for grids. */
export const MediaTile: React.FC<{ file: SentFile; video: boolean; about: string }> = ({ file, video, about }) => {
  const [viewing, setViewing] = useState<HTMLImageElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => (video ? setPlaying(true) : setViewing(imageRef.current))}
        aria-label={`${video ? 'Play video' : 'Open photo'} from ${about}`}
        className="relative block aspect-square w-full overflow-hidden bg-soft outline-offset-[-4px] transition duration-200 active:brightness-75"
      >
        <img ref={imageRef} src={filePreview(file.id)} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
        {video && (
          <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/60 to-transparent px-1.5 pb-1 pt-4 text-xs font-medium tabular-nums text-white">
            <Play size={12} fill="currentColor" /> {formatLength(file.seconds ?? 0)}
          </span>
        )}
      </button>
      {viewing && <PhotoViewer from={viewing} src={fileSrc(file.id)} name={file.name} alt={`Photo from ${about}`} onClose={() => setViewing(null)} />}
      {playing && <VideoScreen file={file} onClose={() => setPlaying(false)} />}
    </>
  );
};

/** A sheet of paper with a folded corner and the file's ending on it. */
export const Paper: React.FC<{ name: string; className?: string }> = ({ name, className = 'h-11 w-9' }) => {
  const ending = endingOf(name);
  return (
    <svg viewBox="0 0 36 44" className={`shrink-0 ${className}`} aria-hidden>
      <path d="M5 0h18l13 13v26a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5Z" className="paper" />
      <path d="M23 0l13 13h-8a5 5 0 0 1-5-5Z" fill="#000" opacity=".22" />
      <text x="18" y="34" textAnchor="middle" fontSize={ending.length > 4 ? 8 : 10} fontWeight="700" fill="#fff">
        {ending}
      </text>
    </svg>
  );
};

export const Document: React.FC<{ file: SentFile }> = ({ file }) => {
  const part = uploads.use((state) => state[file.id]);
  const about = (
    <>
      <Paper name={file.name} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[0.95rem] font-medium leading-snug [overflow-wrap:anywhere]">{file.name}</span>
        <span className="block text-[0.8125rem] tabular-nums opacity-80">{part === undefined ? formatSize(file.size) : `${formatSize(file.size * part)} of ${formatSize(file.size)}`}</span>
      </span>
    </>
  );
  const row = 'flex w-[15.5rem] max-w-full items-center gap-3 py-1 text-left';
  if (part !== undefined) {
    return (
      <span className={row}>
        {about}
        <Sending id={file.id} part={part} />
      </span>
    );
  }
  return (
    <Download id={file.id} src={fileSrc(file.id)} name={file.name} aria-label={`Download ${file.name}, ${formatSize(file.size)}`} className={row}>
      {(state) => (
        <>
          {about}
          {state}
        </>
      )}
    </Download>
  );
};

export const PlaceCard: React.FC<{ text: string }> = ({ text }) => {
  const place = readPlace(text);
  if (!place) return null;
  return (
    <a href={mapLink(place)} target="_blank" rel="noopener noreferrer" aria-label="Open this location in Maps" className="block w-[16rem] max-w-full">
      <MapView place={place} className="h-[8.5rem] rounded-[1.05rem]" />
    </a>
  );
};
