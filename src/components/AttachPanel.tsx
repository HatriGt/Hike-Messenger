import React from 'react';
import { Camera, FileText, Images, MapPin } from 'lucide-react';
import PhotoInput from './PhotoInput';

interface AttachPanelProps {
  camera: boolean;
  disabled: boolean;
  onFiles: (files: File[], asDocuments: boolean) => void;
  onLocation: () => void;
}

const Choice: React.FC<{ colour: string; label: string; children: React.ReactNode }> = ({ colour, label, children }) => (
  <>
    <span className="attach-icon flex h-14 w-14 items-center justify-center rounded-[1.25rem] text-white" style={{ background: colour }}>
      {children}
    </span>
    <span className="text-[0.8125rem] font-medium">{label}</span>
  </>
);
const CHOICE = 'attach group flex flex-col items-center gap-2 rounded-2xl py-2 disabled:opacity-50';

/** What else can be sent. Opens where the keyboard would be. */
const AttachPanel: React.FC<AttachPanelProps> = ({ camera, disabled, onFiles, onLocation }) => (
  <div className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
    <div className={`mx-auto grid max-w-md px-2 py-4 ${camera ? 'grid-cols-4' : 'grid-cols-3'}`}>
      <PhotoInput label="Photos and videos" accept="image/*,video/*" multiple disabled={disabled} onFiles={(files) => onFiles(files, false)} className={CHOICE}>
        <Choice colour="#7c4dff" label="Gallery"><Images size={25} /></Choice>
      </PhotoInput>
      {camera && (
        <PhotoInput label="Take a photo" accept="image/*" capture="environment" disabled={disabled} onFiles={(files) => onFiles(files, false)} className={CHOICE}>
          <Choice colour="#e0336e" label="Camera"><Camera size={25} /></Choice>
        </PhotoInput>
      )}
      <PhotoInput label="Documents and other files" accept="" multiple disabled={disabled} onFiles={(files) => onFiles(files, true)} className={CHOICE}>
        <Choice colour="#1a73e8" label="Document"><FileText size={25} /></Choice>
      </PhotoInput>
      <button type="button" disabled={disabled} onClick={onLocation} aria-label="Share your location" className={CHOICE}>
        <Choice colour="#128a5a" label="Location"><MapPin size={25} /></Choice>
      </button>
    </div>
  </div>
);

export default AttachPanel;
