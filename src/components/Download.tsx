import React, { useState } from 'react';
import { ArrowDownToLine, Check } from 'lucide-react';
import { isApp } from '../phone/is';

interface DownloadProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'download'> {
  src: string;
  name: string;
  /** Set for a document, which the apps open after downloading it. Photos go to the gallery. */
  id?: string;
  /** Gets the picture that shows how it is going. */
  children: (state: React.ReactNode) => React.ReactNode;
  size?: number;
}

/** A link that saves a file. Apps have no downloads of their own, so they hand it to the phone. */
const Download: React.FC<DownloadProps> = ({ src, name, id, size = 21, children, ...rest }) => {
  const [state, setState] = useState<'ready' | 'busy' | 'done' | 'failed'>('ready');
  const save = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (state === 'busy') return;
    setState('busy');
    try {
      const device = await import('../phone/device');
      if (id) await device.openDocument(id, src, name);
      else await device.savePhoto(src, name);
      setState(id ? 'ready' : 'done');
    } catch (error) {
      console.warn('That could not be downloaded:', error);
      setState('failed');
    }
  };
  const picture =
    state === 'busy' ? (
      <span role="status" aria-label="Downloading" className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />
    ) : state === 'done' ? (
      <Check size={size} aria-label="Saved to your gallery" className="pop-in shrink-0" />
    ) : state === 'failed' ? (
      <span role="alert" className="shrink-0 text-xs font-medium">Try again</span>
    ) : (
      <ArrowDownToLine size={size} aria-hidden className="shrink-0 opacity-80" />
    );
  return (
    <a href={src} download={name} {...(isApp && { onClick: save })} {...rest}>
      {children(picture)}
    </a>
  );
};

export default Download;
