import React, { lazy, Suspense } from 'react';
import { STICKERS, type StickerId } from '../stickers';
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

const TABS: { id: PanelTab; label: string }[] = [
  { id: 'stickers', label: 'Stickers' },
  { id: 'emoji', label: 'Emoji' },
];

const ExpressionPanel: React.FC<ExpressionPanelProps> = ({ tab, dark, online, onTab, onEmoji, onSticker }) => (
  <div
    data-panel
    className="pop-in absolute inset-x-3 bottom-full z-20 mb-2 origin-bottom overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl md:left-5 md:right-auto md:w-96 md:origin-bottom-left"
  >
    <div className="relative m-2 grid grid-cols-2 rounded-full bg-soft p-1">
      <span
        aria-hidden
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-surface shadow-sm transition-transform duration-300 ease-out-expo ${
          tab === 'emoji' ? 'translate-x-full' : ''
        }`}
      />
      {TABS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={tab === id}
          onClick={() => onTab(id)}
          className="relative min-h-10 rounded-full text-sm font-medium text-muted transition-colors aria-pressed:text-ink"
        >
          {label}
        </button>
      ))}
    </div>
    <div className="h-[min(21rem,50dvh)]">
      {tab === 'stickers' ? (
        <div className="grid h-full grid-cols-3 content-start gap-1 overflow-y-auto p-2 pt-0">
          {STICKERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              disabled={!online}
              onClick={() => onSticker(id)}
              aria-label={`Send ${label} sticker`}
              className="sticker-button flex items-center justify-center rounded-2xl p-1 transition duration-200 ease-out-expo hover:bg-soft active:scale-90 disabled:opacity-50"
            >
              <Sticker id={id} className="h-24 w-24" />
            </button>
          ))}
        </div>
      ) : (
        <Suspense fallback={<div className="mx-3 h-[calc(100%-0.75rem)] animate-pulse rounded-2xl bg-soft" />}>
          <EmojiPicker
            width="100%"
            height="100%"
            className="emoji-picker"
            theme={(dark ? 'dark' : 'light') as never}
            emojiStyle={'native' as never}
            previewConfig={{ showPreview: false }}
            onEmojiClick={({ emoji }) => onEmoji(emoji)}
          />
        </Suspense>
      )}
    </div>
  </div>
);

export default ExpressionPanel;
