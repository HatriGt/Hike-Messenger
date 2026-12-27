import React from 'react';
import { Ban, FileText, Image, MapPin, Mic, Pencil, Reply as ReplyArrow, Video, X } from 'lucide-react';
import { nameOf } from '../services/chat';
import { filePreview } from '../services/files';
import { readGif } from '../services/gifs';
import { isSticker } from '../stickers';
import type { Reply } from '../types';
import { previewText } from '../utils';
import Sticker from './Sticker';

const ICONS = { photo: Image, video: Video, file: FileText, voice: Mic, location: MapPin, deleted: Ban };

/** A message in a few words, with a small picture of what it holds. */
export const Preview: React.FC<{ message: Omit<Reply, 'id'>; myUid: string }> = ({ message, myUid }) => {
  const Icon = ICONS[message.kind as keyof typeof ICONS];
  return (
    <>
      {Icon && <Icon size={15} aria-hidden className="-mt-0.5 mr-1 inline-block shrink-0" />}
      {previewText(message, myUid)}
    </>
  );
};

const Thumb: React.FC<{ reply: Reply; className: string }> = ({ reply, className }) => {
  const { kind, text, file } = reply;
  if (kind === 'sticker' && isSticker(text)) return <Sticker id={text} bare className={`shrink-0 ${className}`} />;
  const src = kind === 'gif' ? readGif(text)?.src : file && (kind === 'photo' || kind === 'video') ? filePreview(file.id) : '';
  return src ? <img src={src} alt="" referrerPolicy="no-referrer" draggable={false} className={`shrink-0 rounded-lg object-cover ${className}`} /> : null;
};

interface QuoteProps {
  reply: Reply;
  myUid: string;
}

/** The answered message, looking out from behind the answer. */
export const QuotedMessage: React.FC<QuoteProps & { tucked: boolean; onOpen: () => void }> = ({ reply, myUid, tucked, onOpen }) => {
  const who = nameOf(reply.uid);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Answers ${reply.uid === myUid ? 'you' : who}: ${previewText(reply, myUid)}. Go to that message`}
      className={`quote flex max-w-full items-center gap-2.5 text-left ${tucked ? 'quote-tucked' : 'mb-1'}`}
    >
      <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">
        <span className="mr-1.5 font-semibold text-ink">{who}</span>
        <Preview message={reply} myUid={myUid} />
      </span>
      <Thumb reply={reply} className="h-9 w-9" />
    </button>
  );
};

/** On top of the message box while answering. Its parts line up with the buttons below. */
export const ReplyBar: React.FC<QuoteProps & { editing?: boolean; onClose: () => void }> = ({ reply, myUid, editing, onClose }) => (
  <div className="flex items-center border-b border-line py-1 pr-0.5 text-sm leading-5">
    <span className="flex w-11 shrink-0 justify-center text-link">
      {editing ? <Pencil size={19} aria-hidden /> : <ReplyArrow size={20} aria-hidden />}
    </span>
    <span className="min-w-0 flex-1 px-1 py-0.5">
      <span className="block truncate font-semibold">{editing ? 'Edit message' : reply.uid === myUid ? 'Replying to yourself' : `Replying to ${nameOf(reply.uid)}`}</span>
      <span className="block truncate text-muted">
        <Preview message={reply} myUid={myUid} />
      </span>
    </span>
    <Thumb reply={reply} className="ml-1 h-9 w-9" />
    <button type="button" onClick={onClose} className="icon-button w-10" aria-label={editing ? 'Stop editing' : 'Stop replying'} title={editing ? 'Stop editing' : 'Stop replying'}>
      <X size={19} />
    </button>
  </div>
);
