import React from 'react';

interface PhotoInputProps {
  label: string;
  className: string;
  onPhoto: (file: File) => void;
  children: React.ReactNode;
}

/** Opens the photo picker. */
const PhotoInput: React.FC<PhotoInputProps> = ({ label, className, onPhoto, children }) => (
  <label title={label} className={`${className} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-link`}>
    <input
      type="file"
      accept="image/*"
      aria-label={label}
      className="sr-only"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) onPhoto(file);
      }}
    />
    {children}
  </label>
);

export default PhotoInput;
