import React, { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { SendIcon } from './Icons';
import { formatSize, pick, type Picked } from '../services/files';
import FullScreen, { type Screen } from './FullScreen';
import { Paper } from './Attachment';

interface SendFilesProps {
  files: File[];
  asDocuments: boolean;
  name: string;
  onSend: (files: { file: Picked; caption: string }[]) => void;
  onClose: () => void;
}

const ROUND = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition duration-200 hover:bg-white/15 active:scale-90';

/** A last look at what was picked, with room for a few words. */
const SendFiles: React.FC<SendFilesProps> = ({ files, asDocuments, name, onSend, onClose }) => {
  const [items, setItems] = useState<Picked[]>([]);
  const [ready, setReady] = useState(false);
  const [openId, setOpenId] = useState('');
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const screen = useRef<Screen>(null);
  const sent = useRef(false);
  const open = items.find(({ id }) => id === openId) ?? items[0];

  useEffect(() => {
    let current = true;
    const mine: Picked[] = [];
    (async () => {
      // One after another: several large photos at once can be too much for a phone.
      for (const file of files) {
        const item = await pick(file, asDocuments);
        if (!current) return URL.revokeObjectURL(item.src);
        mine.push(item);
        setItems((before) => [...before, item]);
      }
      setReady(true);
    })();
    return () => {
      current = false;
      if (!sent.current) mine.forEach(({ src }) => URL.revokeObjectURL(src));
    };
  }, [files, asDocuments]);

  const remove = (id: string) => {
    const at = items.findIndex((item) => item.id === id);
    const left = items.filter((item) => item.id !== id);
    if (!left.length) return screen.current?.close();
    setItems(left);
    setOpenId(left[Math.min(at, left.length - 1)].id);
  };
  const send = () => {
    if (!ready || sent.current) return;
    sent.current = true;
    onSend(items.map((file) => ({ file, caption: (captions[file.id] ?? '').trim() })));
    screen.current?.close();
  };

  return (
    <FullScreen ref={screen} label={`Send to ${name}`} onClose={onClose}>
      <form
        className="flex h-full flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <header className="flex items-center gap-1 px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <button type="button" onClick={() => screen.current?.close()} className={ROUND} aria-label="Cancel" data-first>
            <X size={23} />
          </button>
          <h2 className="min-w-0 flex-1 truncate px-1 text-lg font-semibold">Send to {name}</h2>
          {items.length > 1 && open && (
            <button type="button" onClick={() => remove(open.id)} className={ROUND} aria-label="Leave this one out" title="Leave this one out">
              <Trash2 size={21} />
            </button>
          )}
        </header>

        <div className="relative min-h-0 flex-1">
          {!open ? (
            <span role="status" aria-label="Getting your files ready" className="absolute left-1/2 top-1/2 -ml-4 -mt-4 h-8 w-8 animate-spin rounded-full border-[3px] border-white border-t-transparent" />
          ) : open.kind === 'video' ? (
            <video key={open.id} src={open.src} poster={open.preview} controls playsInline className="fade-in h-full w-full object-contain" />
          ) : open.kind === 'file' ? (
            <div key={open.id} className="fade-in flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
              <Paper name={open.name} className="h-32 w-[6.5rem]" />
              <p className="line-clamp-3 font-medium [overflow-wrap:anywhere]">{open.name}</p>
              <p className="-mt-3 text-sm text-white/70">{formatSize(open.size)}</p>
            </div>
          ) : (
            <img key={open.id} src={open.src} alt={open.name} className="fade-in h-full w-full object-contain" />
          )}
        </div>

        {files.length > 1 && (
          <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto px-3 pt-3">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setOpenId(item.id)}
                aria-label={`${i + 1} of ${items.length}: ${item.name}`}
                aria-pressed={item.id === open?.id}
                className="pop-in flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/10 opacity-60 ring-inset transition-opacity aria-pressed:opacity-100 aria-pressed:outline aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-white"
              >
                {item.preview ? <img src={item.preview} alt="" className="h-full w-full object-cover" /> : <Paper name={item.name} className="h-9 w-[1.85rem]" />}
              </button>
            ))}
          </div>
        )}
        <div className="flex shrink-0 items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          {open && open.kind !== 'gif' ? (
            <input
              key={open.id}
              value={captions[open.id] ?? ''}
              maxLength={2000}
              onChange={(e) => setCaptions({ ...captions, [open.id]: e.target.value })}
              placeholder="Add a caption"
              aria-label="Caption"
              enterKeyHint="send"
              className="h-[3.125rem] min-w-0 flex-1 rounded-full bg-white/[0.14] px-5 text-white caret-white outline-none placeholder:text-white/70 focus:bg-white/20"
            />
          ) : (
            <span className="flex-1" />
          )}
          <button type="submit" disabled={!ready} aria-label={items.length > 1 ? `Send ${items.length} files` : 'Send'} className="relative flex h-[3.125rem] w-[3.125rem] shrink-0 items-center justify-center rounded-full bg-accent transition duration-300 ease-spring active:scale-[0.86] disabled:opacity-60">
            <SendIcon size={22} />
            {items.length > 1 && <span className="absolute -right-0.5 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-semibold tabular-nums text-black">{items.length}</span>}
          </button>
        </div>
      </form>
    </FullScreen>
  );
};

export default SendFiles;
