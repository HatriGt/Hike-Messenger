import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Type, X } from 'lucide-react';
import { SendIcon } from './Icons';
import { photoData, publish, readPhoto } from '../services/timeline';
import { STORY_STYLES, storyTextSize } from '../stories';
import type { StoryStyle } from '../types';
import FullScreen, { type Screen } from './FullScreen';
import PhotoInput from './PhotoInput';

const ROUND = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/30 transition active:scale-90';

/** A story is words on a background, or a photo with a caption. */
const StoryComposer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [style, setStyle] = useState<StoryStyle>('sky');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const screen = useRef<Screen>(null);
  const leave = () => screen.current?.close();
  const body = text.trim();

  const pick = (file: File) =>
    readPhoto(file).then(
      (address) => {
        setError('');
        setPhoto(address);
      },
      () => setError('That photo can’t be opened. Try another one.')
    );

  const share = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await publish({ story: true, text: body, ...(photo ? { photo: photoData(photo) } : { style }) });
      leave();
    } catch (e) {
      console.error('Could not share story:', e);
      setError('Your story wasn’t shared. Check your connection and try again.');
      setBusy(false);
    }
  };

  return (
    <FullScreen ref={screen} label="New story" onClose={onClose}>
      <form onSubmit={share} className="relative flex h-full flex-col transition-[background] duration-300" style={photo ? undefined : { background: STORY_STYLES[style].background }}>
        {photo && <img src={photo} alt="Your photo" className="absolute inset-0 h-full w-full object-contain" />}
        <header className="relative flex items-center gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button type="button" className={ROUND} onClick={leave} aria-label="Close">
            <X size={22} />
          </button>
          <span className="flex-1" />
          {photo ? (
            <button type="button" className={ROUND} onClick={() => setPhoto('')} aria-label="Use words only" title="Use words only">
              <Type size={20} />
            </button>
          ) : (
            <PhotoInput label="Add a photo" onPhoto={pick} className="flex h-11 items-center gap-2 rounded-full bg-black/30 px-4 font-medium">
              <ImageIcon size={20} /> Photo
            </PhotoInput>
          )}
        </header>

        {photo ? (
          <span className="flex-1" />
        ) : (
          <div className="relative flex min-h-0 flex-1 items-center px-7">
            {/* The hidden copy makes the box as tall as its words. */}
            <div className="grid max-h-full w-full overflow-y-auto text-center font-bold leading-tight tracking-tight [&>*]:[grid-area:1/1]" style={{ fontSize: storyTextSize(text) }}>
              <span aria-hidden className="invisible whitespace-pre-wrap [overflow-wrap:anywhere]">
                {text || 'What’s happening?'}{' '}
              </span>
              <textarea
                data-first
                rows={1}
                value={text}
                maxLength={200}
                onChange={(e) => setText(e.target.value)}
                placeholder="What’s happening?"
                aria-label="Story text"
                className="h-full w-full resize-none overflow-hidden bg-transparent text-center text-white caret-white outline-none [font-size:inherit!important] [overflow-wrap:anywhere] placeholder:text-white/70"
              />
            </div>
          </div>
        )}

        <footer className={`relative space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t to-transparent pt-12 ${photo ? 'from-black/80' : 'from-black/45'}`}>
          {error && (
            <p role="alert" className="rounded-xl bg-black/60 p-3 text-center text-sm font-medium">
              {error}
            </p>
          )}
          {photo ? (
            <input
              value={text}
              maxLength={200}
              onChange={(e) => setText(e.target.value)}
              placeholder="Add a caption"
              aria-label="Caption"
              className="w-full rounded-full border border-white/40 bg-black/40 px-5 py-3 text-white caret-white placeholder:text-white/80"
            />
          ) : (
            <div role="radiogroup" aria-label="Background" className="flex justify-center gap-1">
              {(Object.keys(STORY_STYLES) as StoryStyle[]).map((name) => (
                <button key={name} type="button" role="radio" aria-checked={style === name} aria-label={STORY_STYLES[name].label} onClick={() => setStyle(name)} className="group p-1.5">
                  <span className="block h-8 w-8 rounded-full border-2 border-white/60 transition duration-200 ease-out-expo group-aria-checked:scale-125 group-aria-checked:border-white" style={{ background: STORY_STYLES[name].background }} />
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center gap-3">
            <p className="flex-1 text-sm leading-snug text-white">Friends you’ve chatted with can see this for 24 hours.</p>
            <button type="submit" disabled={busy || (!body && !photo)} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 font-semibold text-[#14181f] transition active:scale-95 disabled:opacity-60">
              {busy ? 'Sharing…' : 'Share'}
              {!busy && <SendIcon size={18} />}
            </button>
          </div>
        </footer>
      </form>
    </FullScreen>
  );
};

export default StoryComposer;
