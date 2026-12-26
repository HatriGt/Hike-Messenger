import React from 'react';
import PhotoInput from './PhotoInput';
import { INK } from './stickerArt';

interface AttachPanelProps {
  camera: boolean;
  disabled: boolean;
  onFiles: (files: File[], asDocuments: boolean) => void;
  onLocation: () => void;
}

/** Little drawings in the style of the stickers. */
const Drawing: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <>
    <svg viewBox="0 0 48 48" aria-hidden className="attach-icon h-[3.25rem] w-[3.25rem]" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
    <span className="text-[0.8125rem] font-medium">{label}</span>
  </>
);
const Gallery = () => (
  <Drawing label="Gallery">
    <rect x="6" y="9" width="29" height="27" rx="5" fill="#ff7d9c" transform="rotate(-11 20 22)" />
    <g transform="rotate(5 28 27)">
      <path d="M17 13h22a5 5 0 0 1 5 5v18a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5V18a5 5 0 0 1 5-5Z" fill="#2bb8ff" />
      <circle cx="35.5" cy="21" r="4" fill="#ffd23f" />
      <path d="m12 34 8.200-9.200a2.500 2.500 0 0 1 3.700 0L38.500 41H17a5 5 0 0 1-5-5Z" fill="#0f9f6e" />
      <path d="m27.500 33 4-4a2.500 2.500 0 0 1 3.500 0l9 8.500A5 5 0 0 1 39 41h-8Z" fill="#35c98f" />
    </g>
  </Drawing>
);
const Camera = () => (
  <Drawing label="Camera">
    <path d="M16.500 11.500 18 8.800A3.500 3.500 0 0 1 21 7h7a3.500 3.500 0 0 1 3 1.800l1.500 2.700Z" fill="#d99500" />
    <rect x="4" y="11" width="40" height="29" rx="7" fill="#ffc72e" />
    <path d="M4 24h40v9a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7Z" fill="#f0a800" />
    <circle cx="24" cy="25.500" r="10.500" fill="#fff" />
    <circle cx="24" cy="25.500" r="8" fill={INK} />
    <circle cx="24" cy="25.500" r="4.600" fill="#2bb8ff" />
    <circle cx="21.700" cy="23" r="1.800" fill="#fff" />
    <circle cx="38" cy="17" r="2.200" fill="#f43f6b" />
  </Drawing>
);
const Document = () => (
  <Drawing label="Document">
    <path d="M13 4h15l12 12v23a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Z" fill="#8b6cf6" />
    <path d="m28 4 12 12h-8a4 4 0 0 1-4-4Z" fill="#c9bbff" />
    <path d="M15.500 23.500h17M15.500 30h17M15.500 36.500h9" stroke="#fff" strokeWidth="3" />
  </Drawing>
);
const Location = () => (
  <Drawing label="Location">
    <path d="m4 25 12-5v19L6.700 42.900A2 2 0 0 1 4 41Z" fill="#35c98f" />
    <path d="m16 20 16 5v19l-16-5Z" fill="#0f9f6e" />
    <path d="m32 25 9.300-3.900A2 2 0 0 1 44 23v16l-12 5Z" fill="#35c98f" />
    <path d="m4 35 12-4 16 6 12-5" fill="none" stroke="#ffe08a" strokeWidth="3" strokeLinecap="butt" />
    <path d="M24 34C16 25.500 12.500 20.500 12.500 15a11.500 11.500 0 0 1 23 0c0 5.500-3.500 10.500-11.500 19Z" fill="#f43f6b" />
    <circle cx="24" cy="15" r="4.500" fill="#fff" />
  </Drawing>
);
const CHOICE = 'attach flex flex-col items-center gap-1.5 rounded-2xl py-2 disabled:opacity-50';

/** What else can be sent. Opens where the keyboard would be. */
const AttachPanel: React.FC<AttachPanelProps> = ({ camera, disabled, onFiles, onLocation }) => (
  <div className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
    <div className={`mx-auto grid max-w-md px-2 py-4 ${camera ? 'grid-cols-4' : 'grid-cols-3'}`}>
      <PhotoInput label="Photos and videos" accept="image/*,video/*" multiple disabled={disabled} onFiles={(files) => onFiles(files, false)} className={CHOICE}>
        <Gallery />
      </PhotoInput>
      {camera && (
        <PhotoInput label="Take a photo" accept="image/*" capture="environment" disabled={disabled} onFiles={(files) => onFiles(files, false)} className={CHOICE}>
          <Camera />
        </PhotoInput>
      )}
      <PhotoInput label="Documents and other files" accept="" multiple disabled={disabled} onFiles={(files) => onFiles(files, true)} className={CHOICE}>
        <Document />
      </PhotoInput>
      <button type="button" disabled={disabled} onClick={onLocation} aria-label="Share your location" className={CHOICE}>
        <Location />
      </button>
    </div>
  </div>
);

export default AttachPanel;
