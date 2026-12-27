import React, { memo, useState } from 'react';
import { Check } from 'lucide-react';
import { usePacks } from '../hooks/usePacks';
import { useNow } from '../hooks/useNow';
import { labelOf, PACKS, picksFor, type Pack, type StickerId } from '../stickers';
import Dialog from './Dialog';
import Sticker from './Sticker';

/** What to show: a pack, and the sticker that was tapped. */
interface Shown {
  pack: Pack;
  sticker: StickerId;
}

const PackDialog: React.FC<Shown & { onClose: () => void }> = ({ pack, sticker, onClose }) => {
  const { added, toggle } = usePacks();
  const [shown, setShown] = useState({ id: sticker, turn: 0 });
  const has = added.includes(pack.id);
  return (
    <Dialog title={pack.name} onClose={onClose}>
      <figure className="flex flex-col items-center">
        <Sticker key={shown.turn} id={shown.id} play className="pop-in h-44 w-44" />
        <figcaption className="sr-only">{labelOf(shown.id)}</figcaption>
      </figure>
      <button type="button" onClick={() => toggle(pack.id)} className={`${has ? 'quiet-button' : 'primary-button'} mb-3 mt-4 w-full`}>
        {has ? 'Remove from my stickers' : 'Add to my stickers'}
      </button>
      <div className="-mx-2 grid grid-cols-4 gap-1">
        {pack.stickers.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={shown.id === id}
            aria-label={`Preview ${labelOf(id)}`}
            onClick={() => setShown(({ turn }) => ({ id, turn: turn + 1 }))}
            className="sticker-button rounded-2xl p-1 transition duration-200 ease-out-expo active:scale-90 aria-pressed:bg-soft"
          >
            <Sticker id={id} className="w-full" />
          </button>
        ))}
      </div>
    </Dialog>
  );
};

const StickerRow: React.FC<{ stickers: StickerId[]; columns: string; onOpen: (id: StickerId) => void }> = ({ stickers, columns, onOpen }) => (
  <div className={`-mx-1.5 grid ${columns}`}>
    {stickers.map((id) => (
      <button key={id} type="button" onClick={() => onOpen(id)} aria-label={`Preview ${labelOf(id)}`} className="sticker-button rounded-2xl p-1.5 transition duration-200 ease-out-expo active:scale-90">
        <Sticker id={id} className="w-full" />
      </button>
    ))}
  </div>
);

const PackRow: React.FC<{ pack: Pack; first: StickerId[]; onOpen: (shown: Shown) => void }> = ({ pack, first, onOpen }) => {
  const { added, toggle } = usePacks();
  const has = added.includes(pack.id);
  return (
    <li className="border-t border-line pb-3 pt-2 first:border-t-0">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => onOpen({ pack, sticker: pack.cover })} className="min-h-12 min-w-0 flex-1 truncate rounded-lg text-left text-[1.0625rem] font-semibold">
          {pack.name} <span className="ml-1 text-sm font-normal text-muted">{pack.stickers.length} stickers</span>
        </button>
        <button
          type="button"
          aria-pressed={has}
          aria-label={`${pack.name} in my stickers`}
          onClick={() => toggle(pack.id)}
          className="-mr-2 flex min-h-11 items-center gap-1 rounded-full px-3 text-[0.9375rem] font-semibold text-link transition duration-200 ease-out-expo active:scale-95 aria-pressed:font-medium aria-pressed:text-muted"
        >
          {has && <Check size={17} strokeWidth={2.5} className="pop-in" />}
          {has ? 'Added' : 'Add'}
        </button>
      </div>
      <StickerRow stickers={first} columns="grid-cols-4" onOpen={(sticker) => onOpen({ pack, sticker })} />
    </li>
  );
};

/** The stickers themselves do the talking here: a few that fit the moment, then every pack. */
const StickerShop: React.FC<{ search: string }> = ({ search }) => {
  const now = useNow();
  const [open, setOpen] = useState<Shown | null>(null);
  const term = search.trim().toLowerCase();
  const picks = picksFor(new Date(now));
  const matches = PACKS.flatMap((pack) => {
    const named = !term || pack.name.toLowerCase().includes(term);
    const fitting = named ? pack.stickers : pack.stickers.filter((id) => labelOf(id).toLowerCase().includes(term));
    return fitting.length ? [{ pack, first: fitting.slice(0, 4) }] : [];
  });

  return (
    <div className="px-4 pb-8 pt-4">
      {!term && (
        <section aria-label={picks.title} className="pb-4">
          <h2 className="pb-1 text-xl font-bold tracking-tight">{picks.title}</h2>
          <StickerRow
            stickers={picks.stickers}
            columns="grid-cols-3"
            onOpen={(sticker) => {
              const pack = PACKS.find(({ stickers }) => stickers.includes(sticker));
              if (pack) setOpen({ pack, sticker });
            }}
          />
        </section>
      )}
      {matches.length ? (
        <section aria-label="Sticker packs">
          {!term && <h2 className="pb-1 text-xl font-bold tracking-tight">All packs</h2>}
          <ul>
            {matches.map(({ pack, first }) => (
              <PackRow key={pack.id} pack={pack} first={first} onOpen={setOpen} />
            ))}
          </ul>
        </section>
      ) : (
        <p className="p-10 text-center text-muted">No stickers match “{search.trim()}”</p>
      )}
      {open && <PackDialog {...open} onClose={() => setOpen(null)} />}
    </div>
  );
};

export default memo(StickerShop);
