import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Clock3, ImageUp, Search, Smile } from 'lucide-react';
import { usePacks } from '../hooks/usePacks';
import { useRecents } from '../hooks/useRecents';
import { findGifs, gifKey, movingEmoji, readGif, uploadGif, type FoundGif } from '../services/gifs';
import { labelOf, PACKS, type StickerId } from '../stickers';
import { motionOk } from '../utils';
import { StickerFace } from './Icons';
import PhotoInput from './PhotoInput';
import Sticker from './Sticker';

const EmojiPicker = lazy(() => import('emoji-picker-react'));

export type PanelTab = 'recent' | 'emoji' | 'gifs' | 'stickers';

/** Fills up the recent emoji until someone has their own favourites. */
const POPULAR = ['😂', '❤️', '😍', '🙏', '😭', '👍', '🔥', '🥳', '😘', '🤣', '😊', '🤔', '😎', '🙈', '💯', '🎉'];

const TABS = [
  { id: 'recent', label: 'Recent', Icon: Clock3 },
  { id: 'emoji', label: 'Emoji', Icon: Smile },
  { id: 'gifs', label: 'GIFs', Icon: null },
  { id: 'stickers', label: 'Stickers', Icon: StickerFace },
] as const;

interface ExpressionPanelProps {
  tab: PanelTab;
  dark: boolean;
  online: boolean;
  onTab: (tab: PanelTab) => void;
  onEmoji: (emoji: string) => void;
  onSticker: (id: StickerId) => void;
  onGif: (text: string) => void;
  onError: (message: string) => void;
}

const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="px-1.5 pb-1.5 pt-3 text-sm font-semibold text-muted">{children}</h3>
);

const STICKER_GRID = 'grid grid-cols-4 gap-1 sm:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]';

const StickerButton: React.FC<{ id: StickerId; online: boolean; onSend: (id: StickerId) => void }> = ({ id, online, onSend }) => (
  <button
    type="button"
    disabled={!online}
    onClick={() => onSend(id)}
    aria-label={`Send ${labelOf(id)} sticker`}
    className="sticker-button flex items-center justify-center rounded-2xl p-1 transition duration-200 ease-out-expo hover:bg-soft active:scale-90 disabled:opacity-50"
  >
    <Sticker id={id} className="w-full max-w-[6.5rem]" />
  </button>
);

const GifButton: React.FC<{ src: string; label: string; online: boolean; square?: boolean; ratio?: number; onSend: () => void }> = ({ src, label, online, square, ratio, onSend }) => (
  <button
    type="button"
    disabled={!online}
    onClick={onSend}
    aria-label={label}
    className={`relative block w-full overflow-hidden rounded-xl bg-soft transition duration-200 ease-out-expo hover:brightness-95 active:scale-95 disabled:opacity-50 ${square ? 'aspect-square' : 'mb-1.5 break-inside-avoid'}`}
    style={ratio ? { aspectRatio: ratio } : undefined}
  >
    <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className={`h-full w-full ${src.includes('/notoemoji/') ? 'object-contain p-2' : 'object-cover'}`} />
  </button>
);

/** `strip` keeps them on one row that scrolls sideways. */
const RecentGifs: React.FC<{ gifs: string[]; strip?: boolean; online: boolean; onGif: (text: string) => void }> = ({ gifs, strip, online, onGif }) => (
  <div className={strip ? 'no-scrollbar -mx-2.5 grid auto-cols-[4.5rem] grid-flow-col justify-start gap-1.5 overflow-x-auto px-2.5' : 'grid grid-cols-4 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]'}>
    {gifs.map((text, i) => {
      const gif = readGif(text);
      return gif && <GifButton key={text} square src={gif.src} label={`Send recent GIF ${i + 1}`} online={online} onSend={() => onGif(text)} />;
    })}
  </div>
);

type Part = Omit<ExpressionPanelProps, 'tab' | 'dark'> & { recents: ReturnType<typeof useRecents> };

/** Everything used lately, in one place. A phone shows a row of each without scrolling. */
const Recent: React.FC<Part> = ({ recents, online, onTab, onEmoji, onSticker, onGif }) => {
  const emoji = [...new Set([...recents.emoji, ...POPULAR])].slice(0, 16);
  const more = (tab: PanelTab, text: string) => (
    <button type="button" onClick={() => onTab(tab)} className="min-h-11 w-full rounded-2xl bg-soft px-4 text-sm font-medium text-link transition active:scale-[0.98]">
      {text}
    </button>
  );
  return (
    <>
      <Heading>Emoji</Heading>
      <div className="grid grid-cols-8 sm:grid-cols-[repeat(auto-fill,minmax(3rem,1fr))]">
        {emoji.map((one, i) => (
          <button key={one} type="button" onClick={() => onEmoji(one)} aria-label={`Add ${one}`} className={`${i < 8 ? 'flex' : 'hidden sm:flex'} h-11 items-center justify-center rounded-xl text-[1.7rem] leading-none transition duration-200 ease-out-expo hover:bg-soft active:scale-90`}>
            {one}
          </button>
        ))}
      </div>
      <Heading>GIFs</Heading>
      {recents.gifs.length ? <RecentGifs strip gifs={recents.gifs} online={online} onGif={onGif} /> : more('gifs', 'Pick your first GIF')}
      <Heading>Stickers</Heading>
      {recents.stickers.length ? (
        <div className={STICKER_GRID}>
          {recents.stickers.slice(0, 8).map((id) => (
            <StickerButton key={id} id={id} online={online} onSend={onSticker} />
          ))}
        </div>
      ) : (
        more('stickers', 'Pick your first sticker')
      )}
    </>
  );
};

const Gifs: React.FC<Part> = ({ recents, online, onGif, onError }) => {
  const [searchable, setSearchable] = useState(false);
  const [words, setWords] = useState('');
  const [found, setFound] = useState<FoundGif[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const term = words.trim();

  useEffect(() => {
    let current = true;
    gifKey().then((key) => current && setSearchable(!!key));
    return () => {
      current = false;
    };
  }, []);
  useEffect(() => {
    if (!searchable) return;
    const stop = new AbortController();
    const timer = setTimeout(
      () =>
        findGifs(term, stop.signal).then(
          (gifs) => {
            setFailed(false);
            setFound(gifs);
          },
          () => !stop.signal.aborted && setFailed(true)
        ),
      term ? 400 : 0
    );
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [searchable, term]);

  const upload = async (file: File) => {
    setUploading(true);
    onError('');
    try {
      onGif(await uploadGif(file));
    } catch (e) {
      onError(e instanceof Error && e.message.includes(' ') ? e.message : 'Your GIF wasn’t sent. Check it and try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="flex gap-2 pt-2">
        {searchable && (
          <label className="relative min-w-0 flex-1">
            <Search size={18} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={words} maxLength={50} onChange={(e) => setWords(e.target.value)} placeholder="Search GIPHY" aria-label="Search GIPHY for GIFs" className="field rounded-full py-2 pl-10" />
          </label>
        )}
        <PhotoInput
          label="Send a GIF from this device"
          accept="image/gif"
          disabled={uploading || !online}
          onPhoto={upload}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-soft px-4 text-sm font-medium text-link ${searchable ? 'shrink-0' : 'w-full'}`}
        >
          <ImageUp size={19} />
          {uploading ? 'Sending…' : searchable ? 'Upload' : 'Send a GIF from this device'}
        </PhotoInput>
      </div>
      {!term && recents.gifs.length > 0 && (
        <>
          <Heading>Recent</Heading>
          <RecentGifs gifs={recents.gifs} online={online} onGif={onGif} />
        </>
      )}
      {!term && (
        <>
          <Heading>Moving emoji</Heading>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]">
            {movingEmoji.map(({ emoji, text }) => (
              <GifButton key={text} square src={text.split('#')[0]} label={`Send moving ${emoji}`} online={online} onSend={() => onGif(text)} />
            ))}
          </div>
          <p className="px-1.5 pt-2 text-xs text-muted">Moving emoji by Google Noto, CC BY 4.0</p>
        </>
      )}
      {searchable && (
        <>
          <Heading>{term ? `GIFs for “${term}”` : 'Popular now'}</Heading>
          {failed ? (
            <p role="alert" className="p-4 text-center text-sm text-muted">GIF search isn’t answering. Try again in a bit.</p>
          ) : !found ? (
            <div className="h-32 animate-pulse rounded-2xl bg-soft" role="status" aria-label="Loading GIFs" />
          ) : found.length ? (
            <div className="columns-2 gap-1.5 sm:columns-4">
              {found.map(({ text, preview, title }) => (
                <GifButton key={text} src={preview.src} ratio={preview.width / preview.height} label={`Send GIF${title ? `: ${title}` : ''}`} online={online} onSend={() => onGif(text)} />
              ))}
            </div>
          ) : (
            <p className="p-4 text-center text-sm text-muted">No GIFs for “{term}”</p>
          )}
          <p className="px-1.5 pt-2 text-xs text-muted">Powered by GIPHY</p>
        </>
      )}
    </>
  );
};

/** Recent stickers first, then every pack, in one long list. The strip on top jumps to a pack. */
const Stickers: React.FC<Part & { areaRef: React.RefObject<HTMLDivElement> }> = ({ recents, online, onSticker, areaRef }) => {
  const { added } = usePacks();
  const sections = [
    ...(recents.stickers.length ? [{ id: 'recent', name: 'Recent', cover: null, stickers: recents.stickers }] : []),
    ...added.flatMap((id) => PACKS.filter((pack) => pack.id === id)),
  ];
  const [open, setOpen] = useState(sections[0]?.id);
  const stripRef = useRef<HTMLDivElement>(null);
  const sectionOf = (id: string) => areaRef.current?.querySelector<HTMLElement>(`[data-pack="${id}"]`);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const follow = () => {
      const packs = [...area.querySelectorAll<HTMLElement>('[data-pack]')];
      const atEnd = area.scrollTop + area.clientHeight >= area.scrollHeight - 2;
      const line = area.getBoundingClientRect().top + 90;
      const current = atEnd && area.scrollTop > 0 ? packs[packs.length - 1] : packs.filter((pack) => pack.getBoundingClientRect().top <= line).pop();
      if (current?.dataset.pack) setOpen(current.dataset.pack);
    };
    area.addEventListener('scroll', follow, { passive: true });
    return () => area.removeEventListener('scroll', follow);
  }, [areaRef]);
  useEffect(() => {
    const strip = stripRef.current;
    const button = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip && button) strip.scrollTo({ left: button.offsetLeft - strip.clientWidth / 2 + button.offsetWidth / 2, behavior: motionOk() ? 'smooth' : 'auto' });
  }, [open]);

  if (!sections.length) return <p className="p-8 text-center text-muted">No packs yet. Add some in the Stickers tab.</p>;
  return (
    <>
      <div ref={stripRef} className="no-scrollbar sticky top-0 z-[2] -mx-2.5 flex gap-0.5 overflow-x-auto bg-surface px-2.5 py-1">
        {sections.map(({ id, name, cover }) => (
          <button
            key={id}
            type="button"
            aria-pressed={open === id}
            aria-label={name}
            title={name}
            onClick={() => {
              const area = areaRef.current;
              const section = sectionOf(id);
              const strip = stripRef.current?.offsetHeight ?? 0;
              if (area && section) area.scrollTo({ top: section.offsetTop - strip, behavior: motionOk() ? 'smooth' : 'auto' });
            }}
            className="flex h-11 w-12 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-soft aria-pressed:bg-soft aria-pressed:text-link"
          >
            {cover ? <Sticker id={cover} bare className="h-9 w-9" /> : <Clock3 size={21} />}
          </button>
        ))}
      </div>
      {sections.map(({ id, name, stickers }) => (
        <section key={id} data-pack={id} aria-label={name}>
          <Heading>{name}</Heading>
          <div className={STICKER_GRID}>
            {stickers.map((sticker) => (
              <StickerButton key={sticker} id={sticker} online={online} onSend={onSticker} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
};

/** Sits under the message box, where a phone's keyboard would be. */
const ExpressionPanel: React.FC<ExpressionPanelProps> = ({ tab, dark, ...rest }) => {
  const latest = useRecents();
  // Sending one shouldn't shuffle the ones under your finger. They move up once another tab is opened.
  const [recents, setRecents] = useState(latest);
  const [shown, setShown] = useState(tab);
  if (shown !== tab) {
    setShown(tab);
    setRecents(latest);
  }
  const areaRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    areaRef.current?.scrollTo({ top: 0 });
  }, [tab]);
  const part = { ...rest, recents };

  return (
    <div className="border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <div role="tablist" aria-label="Emoji, GIFs and stickers" className="relative mx-2 mt-1.5 grid grid-cols-4 sm:max-w-md">
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1/4 rounded-full bg-soft transition-transform duration-300 ease-out-expo"
          style={{ transform: `translateX(${TABS.findIndex(({ id }) => id === tab) * 100}%)` }}
        />
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => rest.onTab(id)}
            className="relative flex min-h-11 items-center justify-center gap-1.5 rounded-full text-sm font-medium text-muted transition-colors hover:text-ink aria-selected:text-link"
          >
            {Icon ? <Icon size={18} /> : <span aria-hidden className="rounded border-[1.5px] border-current px-[3px] text-[0.625rem] font-bold leading-[0.9rem]">GIF</span>}
            {label}
          </button>
        ))}
      </div>
      <div className="h-[min(18.5rem,42dvh)]">
        {tab === 'emoji' ? (
          <Suspense fallback={<div className="m-3 h-[calc(100%-1.5rem)] animate-pulse rounded-2xl bg-soft" />}>
            <EmojiPicker
              width="100%"
              height="100%"
              className="emoji-picker"
              theme={(dark ? 'dark' : 'light') as never}
              emojiStyle={'native' as never}
              suggestedEmojisMode={'recent' as never}
              autoFocusSearch={false}
              skinTonesDisabled
              previewConfig={{ showPreview: false }}
              onEmojiClick={({ emoji }) => rest.onEmoji(emoji)}
            />
          </Suspense>
        ) : (
          <div key={tab} ref={areaRef} className="fade-in relative h-full overflow-y-auto overscroll-contain px-2.5 pb-3">
            {tab === 'recent' ? <Recent {...part} /> : tab === 'gifs' ? <Gifs {...part} /> : <Stickers {...part} areaRef={areaRef} />}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpressionPanel;
