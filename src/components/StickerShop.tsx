import React, { useRef, useState } from 'react';
import { Check, CircleCheck, Plus } from 'lucide-react';
import { usePacks } from '../hooks/usePacks';
import { labelOf, PACKS, type Pack, type StickerId } from '../stickers';
import { motionOk } from '../utils';
import Dialog from './Dialog';
import Sticker from './Sticker';

const BANNERS: { pack: string; title: string; line: string; pair: [StickerId, StickerId]; sky: string }[] = [
  { pack: 'love', title: 'Love Life', line: 'Say it with a muah', pair: ['kiss', 'hug'], sky: 'linear-gradient(115deg, #d81be0, #7a4cf0 55%, #3f8fe6)' },
  { pack: 'campus', title: 'Campus Gang', line: 'Bunk today, notes tomorrow', pair: ['bunk', 'notes'], sky: 'linear-gradient(115deg, #e8490f, #d9266b 60%, #8b2fc9)' },
  { pack: 'moods', title: 'Big Moods', line: 'When words fall short', pair: ['lol', 'angry'], sky: 'linear-gradient(115deg, #0a62d6, #1487c9 55%, #0c8a72)' },
];

const findPack = (id: string) => PACKS.find((pack) => pack.id === id)!;

const AddButton: React.FC<{ pack: Pack; className?: string }> = ({ pack, className = '' }) => {
  const { added, toggle } = usePacks();
  const has = added.includes(pack.id);
  return (
    <button
      type="button"
      onClick={() => toggle(pack.id)}
      aria-label={has ? `Remove ${pack.name}` : `Add ${pack.name}`}
      className={`${has ? 'quiet-button' : 'primary-button'} min-h-11 gap-1.5 px-5 ${className}`}
    >
      {has ? <Check size={18} /> : <Plus size={18} />}
      {has ? 'Added' : 'Add'}
    </button>
  );
};

const PackDialog: React.FC<{ pack: Pack; onClose: () => void }> = ({ pack, onClose }) => {
  const [playing, setPlaying] = useState<StickerId | null>(null);
  return (
    <Dialog title={pack.name} onClose={onClose}>
      <p className="-mt-3 mb-3 text-muted">{pack.about}</p>
      <div className="grid grid-cols-3 gap-1">
        {pack.stickers.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setPlaying(null);
              requestAnimationFrame(() => setPlaying(id));
            }}
            aria-label={`Preview ${labelOf(id)}`}
            className="sticker-button rounded-2xl p-1 transition-colors hover:bg-soft"
          >
            <Sticker id={id} play={playing === id} className="w-full" />
          </button>
        ))}
      </div>
      <AddButton pack={pack} className="mt-5 w-full" />
    </Dialog>
  );
};

export const MyPacks: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Dialog title="Your sticker packs" onClose={onClose}>
    <p className="-mt-3 mb-3 text-muted">Added packs show up when you send a sticker.</p>
    <ul>
      {PACKS.map((pack) => (
        <li key={pack.id} className="flex items-center gap-3 py-2">
          <Sticker id={pack.cover} bare className="h-14 w-14 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{pack.name}</span>
            <span className="block text-sm text-muted">{pack.stickers.length} stickers</span>
          </span>
          <AddButton pack={pack} />
        </li>
      ))}
    </ul>
  </Dialog>
);

const Shelf: React.FC<{ title: string; packs: Pack[]; onOpen: (pack: Pack) => void }> = ({ title, packs, onOpen }) => {
  const { added } = usePacks();
  return (
    <section aria-label={title} className="pt-7">
      <h2 className="px-5 font-medium">{title}</h2>
      <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-4 pt-3">
        {packs.map((pack) => (
          <button
            key={pack.id}
            type="button"
            onClick={() => onOpen(pack)}
            className="sticker-button w-[8.25rem] shrink-0 rounded-lg bg-surface px-2 pb-3 pt-2 text-center shadow-card transition duration-200 ease-out-expo hover:-translate-y-0.5 active:scale-95 dark:bg-soft"
          >
            <Sticker id={pack.cover} className="mx-auto h-28 w-28" />
            <span className="mt-1 block truncate text-sm font-medium">{pack.name}</span>
            <span className="flex items-center justify-center gap-1 text-[0.8125rem] text-muted">
              {added.includes(pack.id) ? (
                <>
                  <CircleCheck size={15} className="fill-[#3fae2a] text-white" /> Added
                </>
              ) : (
                `${pack.stickers.length} stickers`
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

const StickerShop: React.FC<{ search: string }> = ({ search }) => {
  const [open, setOpen] = useState<Pack | null>(null);
  const [slide, setSlide] = useState(0);
  const slides = useRef<HTMLDivElement>(null);
  const term = search.trim().toLowerCase();

  if (term) {
    const packs = PACKS.filter(
      (pack) => pack.name.toLowerCase().includes(term) || pack.stickers.some((id) => labelOf(id).toLowerCase().includes(term))
    );
    return (
      <>
        {packs.length ? (
          <Shelf title={`Packs with “${search.trim()}”`} packs={packs} onOpen={setOpen} />
        ) : (
          <p className="p-10 text-center text-muted">No stickers match “{search.trim()}”</p>
        )}
        {open && <PackDialog pack={open} onClose={() => setOpen(null)} />}
      </>
    );
  }

  return (
    <div className="pb-6">
      <div
        ref={slides}
        onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
      >
        {BANNERS.map(({ pack, title, line, pair, sky }) => (
          <div key={pack} className="w-full shrink-0 snap-center p-2.5">
            <button
              type="button"
              onClick={() => setOpen(findPack(pack))}
              style={{ background: sky }}
              className="sticker-button relative flex h-40 w-full items-center overflow-hidden rounded-lg px-5 text-left text-white"
            >
              <span aria-hidden className="absolute -bottom-10 -right-6 h-32 w-56 rounded-full bg-white/20" />
              <span className="relative z-[1] w-36">
                <span className="block text-3xl font-bold leading-[1.05] tracking-tight">{title}</span>
                <span className="mt-1.5 block text-sm leading-snug">{line}</span>
              </span>
              <Sticker id={pair[0]} bare play className="absolute bottom-1 right-24 h-32 w-32" />
              <Sticker id={pair[1]} bare play className="absolute bottom-0 right-0 h-32 w-32" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex justify-center">
        {BANNERS.map(({ pack, title }, i) => (
          <button
            key={pack}
            type="button"
            aria-label={`Show ${title}`}
            aria-current={slide === i || undefined}
            onClick={() => slides.current?.scrollTo({ left: i * slides.current.clientWidth, behavior: motionOk() ? 'smooth' : 'auto' })}
            className="group p-2"
          >
            <span className="block h-1.5 w-1.5 rounded-full bg-muted opacity-40 transition group-aria-[current]:scale-125 group-aria-[current]:opacity-100" />
          </button>
        ))}
      </div>
      <Shelf title="New Packs" packs={PACKS.filter((pack) => pack.isNew)} onOpen={setOpen} />
      <Shelf title="Hike Classics" packs={PACKS.filter((pack) => !pack.isNew)} onOpen={setOpen} />
      {open && <PackDialog pack={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

export default StickerShop;
