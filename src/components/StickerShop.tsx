import React, { memo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { usePacks } from '../hooks/usePacks';
import { labelOf, PACKS, type Pack, type StickerId } from '../stickers';
import Dialog from './Dialog';
import Sticker from './Sticker';

/** The big card on top: the festivals pack, while its season lasts. */
const HERO = PACKS[0];

const skyOf = ({ sky: [from, to] }: Pack) => `radial-gradient(circle at 80% 15%, rgb(255 255 255 / .22), transparent 45%), linear-gradient(150deg, ${from}, ${to})`;

const PackDialog: React.FC<{ pack: Pack; onClose: () => void }> = ({ pack, onClose }) => {
  const { added, toggle } = usePacks();
  const [playing, setPlaying] = useState<StickerId | null>(pack.cover);
  const has = added.includes(pack.id);
  return (
    <Dialog title={pack.name} onClose={onClose}>
      <p className="-mt-3 mb-4 text-muted">{pack.about}</p>
      <div className="grid grid-cols-3 gap-1 rounded-3xl p-2" style={{ background: skyOf(pack) }}>
        {pack.stickers.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setPlaying(null);
              requestAnimationFrame(() => setPlaying(id));
            }}
            aria-label={`Preview ${labelOf(id)}`}
            className="sticker-button rounded-2xl transition duration-200 ease-out-expo active:scale-90"
          >
            <Sticker id={id} play={playing === id} className="w-full" />
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-sm text-muted">Tap a sticker to see it move</p>
      <button type="button" onClick={() => toggle(pack.id)} className={`${has ? 'quiet-button' : 'primary-button'} mt-3 w-full gap-2`}>
        {has ? 'Remove from my stickers' : 'Add to my stickers'}
      </button>
    </Dialog>
  );
};

/** One tap adds the pack. A tap anywhere else shows what's in it. */
const Tile: React.FC<{ pack: Pack; onOpen: (pack: Pack) => void }> = ({ pack, onOpen }) => {
  const { added, toggle } = usePacks();
  const has = added.includes(pack.id);
  return (
    <li className="sticker-button relative overflow-hidden rounded-3xl text-white shadow-card transition duration-200 ease-out-expo active:scale-[0.97]" style={{ background: skyOf(pack) }}>
      <button type="button" onClick={() => onOpen(pack)} className="block w-full rounded-3xl px-4 pb-3.5 pt-11 text-left outline-white -outline-offset-4">
        <Sticker id={pack.cover} bare className="mx-auto h-28 w-32" />
        <span className="mt-2 block truncate text-lg font-semibold leading-tight">{pack.name}</span>
        <span className="mt-0.5 block text-balance text-sm leading-snug">{pack.about}</span>
      </button>
      {pack.isNew && <span className="absolute left-3 top-3 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-[#14181f]">New</span>}
      <button
        type="button"
        onClick={() => toggle(pack.id)}
        aria-label={has ? `Remove ${pack.name}` : `Add ${pack.name}`}
        className={`absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full transition duration-200 ease-out-expo active:scale-90 ${has ? 'bg-black/30' : 'bg-white text-[#14181f]'}`}
      >
        {has ? <Check key="has" size={20} strokeWidth={3} className="pop-in" /> : <Plus size={22} strokeWidth={2.75} />}
      </button>
    </li>
  );
};

const StickerShop: React.FC<{ search: string }> = ({ search }) => {
  const { added } = usePacks();
  const [open, setOpen] = useState<Pack | null>(null);
  const term = search.trim().toLowerCase();
  const matches = PACKS.filter(
    (pack) => !term || pack.name.toLowerCase().includes(term) || pack.stickers.some((id) => labelOf(id).toLowerCase().includes(term))
  );
  const mine = added.flatMap((id) => PACKS.filter((pack) => pack.id === id));

  return (
    <div className="px-4 pb-8 pt-4">
      {!term && (
        <>
          <button
            type="button"
            onClick={() => setOpen(HERO)}
            style={{ background: skyOf(HERO) }}
            className="sticker-button relative block h-48 w-full overflow-hidden rounded-3xl p-5 text-left text-white shadow-card transition duration-200 ease-out-expo active:scale-[0.98]"
          >
            <Sticker id="kite" bare className="absolute right-[6.25rem] top-1 h-[5.5rem] w-[5.5rem]" />
            <Sticker id="xmas" bare className="absolute bottom-1 right-[5.75rem] h-[6.5rem] w-[6.5rem]" />
            <Sticker id="newyear" bare play className="absolute bottom-6 right-0 h-32 w-32" />
            <span className="relative flex h-full max-w-[46%] flex-col">
              <span className="text-[1.75rem] font-bold leading-[1.05] tracking-tight">Festive season is here</span>
              <span className="mt-auto inline-flex min-h-10 items-center self-start rounded-full bg-white px-4 text-sm font-semibold text-[#14181f]">See Utsav</span>
            </span>
          </button>

          <section aria-label="My stickers" className="pt-6">
            <h2 className="text-lg font-semibold">My stickers</h2>
            {mine.length ? (
              <ul className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 pt-2">
                {mine.map((pack) => (
                  <li key={pack.id}>
                    <button type="button" onClick={() => setOpen(pack)} className="sticker-button w-[4.75rem] text-center text-xs font-medium transition duration-200 ease-out-expo active:scale-90">
                      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft">
                        <Sticker id={pack.cover} bare className="h-14 w-14" />
                      </span>
                      <span className="mt-1.5 block truncate px-0.5">{pack.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-1 text-muted">Add a pack below and it shows up in your chats.</p>
            )}
          </section>
        </>
      )}

      {matches.length ? (
        <section aria-label="Sticker packs" className={term ? '' : 'pt-6'}>
          <h2 className="text-lg font-semibold">{term ? `Packs with “${search.trim()}”` : 'All packs'}</h2>
          <ul className="grid grid-cols-2 gap-3 pt-3">
            {matches.map((pack) => (
              <Tile key={pack.id} pack={pack} onOpen={setOpen} />
            ))}
          </ul>
        </section>
      ) : (
        <p className="p-10 text-center text-muted">No stickers match “{search.trim()}”</p>
      )}
      {open && <PackDialog pack={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

export default memo(StickerShop);
