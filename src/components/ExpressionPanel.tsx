import React, { lazy, Suspense, useState } from 'react';
import { Clock3, Smile } from 'lucide-react';
import { usePacks, useRecentStickers } from '../hooks/usePacks';
import { labelOf, PACKS, type StickerId } from '../stickers';
import Sticker from './Sticker';

const EmojiPicker = lazy(() => import('emoji-picker-react'));

export type PanelTab = 'stickers' | 'emoji';

interface ExpressionPanelProps {
  tab: PanelTab;
  dark: boolean;
  online: boolean;
  onTab: (tab: PanelTab) => void;
  onEmoji: (emoji: string) => void;
  onSticker: (id: StickerId) => void;
}

/** The pack that was open last, kept while the app is open. */
let lastPack = '';

/** Sits under the message box, where a phone's keyboard would be. Shows one pack at a time. */
const ExpressionPanel: React.FC<ExpressionPanelProps> = ({ tab, dark, online, onTab, onEmoji, onSticker }) => {
  const { added } = usePacks();
  const recent = useRecentStickers();
  // Sending one shouldn't shuffle the ones under your finger.
  const [recentAtFirst] = useState(recent);
  const packs = added.flatMap((id) => PACKS.filter((pack) => pack.id === id));
  const [open, setOpen] = useState(lastPack || (recentAtFirst.length ? 'recent' : packs[0]?.id));
  const pack = packs.find(({ id }) => id === open);
  const stickers = pack?.stickers ?? (open === 'recent' && recentAtFirst.length ? recentAtFirst : packs[0]?.stickers);
  const shown = pack?.id ?? (open === 'recent' && recentAtFirst.length ? 'recent' : packs[0]?.id);

  const choose = (id: string) => {
    lastPack = id;
    setOpen(id);
    onTab('stickers');
  };
  const tabClass =
    'flex h-11 w-12 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-soft aria-pressed:bg-soft aria-pressed:text-link';

  return (
    <div className="panel-in border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <div className="no-scrollbar flex gap-0.5 overflow-x-auto border-b border-line px-2 py-1.5">
        <button type="button" className={tabClass} aria-pressed={tab === 'emoji'} aria-label="Emoji" title="Emoji" onClick={() => onTab('emoji')}>
          <Smile size={22} />
        </button>
        {recentAtFirst.length > 0 && (
          <button type="button" className={tabClass} aria-pressed={tab === 'stickers' && shown === 'recent'} aria-label="Recent stickers" title="Recent" onClick={() => choose('recent')}>
            <Clock3 size={21} />
          </button>
        )}
        {packs.map(({ id, name, cover }) => (
          <button key={id} type="button" className={tabClass} aria-pressed={tab === 'stickers' && shown === id} aria-label={name} title={name} onClick={() => choose(id)}>
            <Sticker id={cover} bare className="h-9 w-9" />
          </button>
        ))}
      </div>
      <div className="h-[min(17.5rem,42dvh)]">
        {tab === 'emoji' ? (
          <Suspense fallback={<div className="m-3 h-[calc(100%-1.5rem)] animate-pulse rounded-2xl bg-soft" />}>
            <EmojiPicker
              width="100%"
              height="100%"
              className="emoji-picker"
              theme={(dark ? 'dark' : 'light') as never}
              emojiStyle={'native' as never}
              autoFocusSearch={false}
              skinTonesDisabled
              previewConfig={{ showPreview: false }}
              onEmojiClick={({ emoji }) => onEmoji(emoji)}
            />
          </Suspense>
        ) : (
          <div key={shown} className="fade-in h-full overflow-y-auto overscroll-contain p-2">
            {stickers ? (
              <div className="grid grid-cols-3 gap-1 sm:grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))]">
                {stickers.map((id) => (
                  <button
                    key={id}
                    type="button"
                    disabled={!online}
                    onClick={() => onSticker(id)}
                    aria-label={`Send ${labelOf(id)} sticker`}
                    className="sticker-button flex items-center justify-center rounded-2xl p-1 transition duration-200 ease-out-expo hover:bg-soft active:scale-90 disabled:opacity-50"
                  >
                    <Sticker id={id} className="w-full max-w-[7.75rem]" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="p-8 text-center text-muted">No packs yet. Add some in the Stickers tab.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpressionPanel;
