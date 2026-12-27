import React from 'react';

interface PhotoInputProps {
  label: string;
  className: string;
  accept?: string;
  disabled?: boolean;
  multiple?: boolean;
  /** Opens this camera instead of the gallery. */
  capture?: 'environment';
  onPhoto?: (file: File) => void;
  onFiles?: (files: File[]) => void;
  children: React.ReactNode;
}

/** Opens the photo picker. */
const PhotoInput: React.FC<PhotoInputProps> = ({ label, className, accept = 'image/*', disabled, multiple, capture, onPhoto, onFiles, children }) => (
  <label title={label} className={`${className} cursor-pointer has-[:disabled]:pointer-events-none has-[:disabled]:opacity-60 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-link`}>
    <input
      type="file"
      accept={accept}
      multiple={multiple}
      capture={capture}
      disabled={disabled}
      aria-label={label}
      className="sr-only"
      onChange={(e) => {
        const files = [...(e.target.files ?? [])];
        e.target.value = '';
        if (!files.length) return;
        onPhoto?.(files[0]);
        onFiles?.(files);
      }}
    />
    {children}
  </label>
);

export default PhotoInput;
