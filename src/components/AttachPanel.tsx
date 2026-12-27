import React from 'react';
import PhotoInput from './PhotoInput';
import cameraIcon from '../media/fluent/camera.svg';
import documentIcon from '../media/fluent/document.svg';
import galleryIcon from '../media/fluent/gallery.svg';
import locationIcon from '../media/fluent/location.svg';

interface AttachPanelProps {
  camera: boolean;
  disabled: boolean;
  onFiles: (files: File[], asDocuments: boolean) => void;
  onLocation: () => void;
}

const Picture: React.FC<{ src: string; label: string }> = ({ src, label }) => (
  <>
    <img src={src} alt="" draggable={false} className="attach-icon h-[3.25rem] w-[3.25rem]" />
    <span className="text-[0.8125rem] font-medium">{label}</span>
  </>
);
const CHOICE = 'attach flex flex-col items-center gap-1.5 rounded-2xl py-2 disabled:opacity-50';

/** What else can be sent. Opens where the keyboard would be. */
const AttachPanel: React.FC<AttachPanelProps> = ({ camera, disabled, onFiles, onLocation }) => (
  <div className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
    <div className={`mx-auto grid max-w-md px-2 py-4 ${camera ? 'grid-cols-4' : 'grid-cols-3'}`}>
      <PhotoInput label="Photos and videos" accept="image/*,video/*" multiple disabled={disabled} onFiles={(files) => onFiles(files, false)} className={CHOICE}>
        <Picture src={galleryIcon} label="Gallery" />
      </PhotoInput>
      {camera && (
        <PhotoInput label="Take a photo" accept="image/*" capture="environment" disabled={disabled} onFiles={(files) => onFiles(files, false)} className={CHOICE}>
          <Picture src={cameraIcon} label="Camera" />
        </PhotoInput>
      )}
      <PhotoInput label="Documents and other files" accept="" multiple disabled={disabled} onFiles={(files) => onFiles(files, true)} className={CHOICE}>
        <Picture src={documentIcon} label="Document" />
      </PhotoInput>
      <button type="button" disabled={disabled} onClick={onLocation} aria-label="Share your location" className={CHOICE}>
        <Picture src={locationIcon} label="Location" />
      </button>
    </div>
  </div>
);

export default AttachPanel;
