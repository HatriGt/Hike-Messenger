import React from 'react';
import { isSticker } from '../stickers';
import type { Reply } from '../types';
import { previewText } from '../utils';
import Sticker from './Sticker';

/** A few words of the message being answered. */
const Quote: React.FC<{ reply: Reply; myUid: string; name: string; className?: string }> = ({ reply, myUid, name, className = '' }) => (
  <span className={`quote flex min-w-0 items-center gap-2 py-1 pl-3 pr-2 text-left text-sm leading-snug ${className}`}>
    <span className="min-w-0 flex-1">
      <span className="block truncate font-semibold">{reply.uid === myUid ? 'You' : name}</span>
      <span className="block truncate opacity-85">{previewText(reply, myUid)}</span>
    </span>
    {reply.kind === 'sticker' && isSticker(reply.text) && <Sticker id={reply.text} bare className="-my-0.5 h-9 w-9 shrink-0" />}
  </span>
);

export default Quote;
