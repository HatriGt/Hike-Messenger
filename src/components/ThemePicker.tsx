import React from 'react';
import { Check } from 'lucide-react';
import { THEMES, type ThemeName } from '../themes';
import Dialog from './Dialog';
import ThemeScene from './ThemeScene';

interface ThemePickerProps {
  current: ThemeName;
  name: string;
  onPick: (theme: ThemeName) => void;
  onClose: () => void;
}

const ThemePicker: React.FC<ThemePickerProps> = ({ current, name, onPick, onClose }) => (
  <Dialog title="Chat theme" onClose={onClose}>
    <p className="-mt-3 mb-4 text-sm text-muted">{name} sees it too.</p>
    <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
      {THEMES.map((theme) => {
        const chosen = theme.name === current;
        return (
          <li key={theme.name}>
            <button type="button" aria-pressed={chosen} onClick={() => onPick(theme.name)} className="group block w-full text-left">
              <span
                data-theme={theme.name}
                className={`chat-theme chat-canvas relative block aspect-[4/5] overflow-hidden rounded-2xl ring-offset-2 ring-offset-surface transition duration-200 ease-out-expo group-active:scale-95 ${
                  chosen ? 'ring-2 ring-link' : ''
                }`}
              >
                <ThemeScene theme={theme.name} still />
                <span aria-hidden className="their-bubble absolute left-2 top-3 h-4 w-3/5 rounded-full rounded-bl-sm shadow-sm" />
                <span aria-hidden className="my-bubble absolute right-2 top-9 h-4 w-1/2 rounded-full rounded-br-sm shadow-sm" />
                {chosen && (
                  <span className="pop-in my-bubble absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full text-white">
                    <Check size={15} strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="mt-1.5 block truncate text-sm font-semibold">{theme.label}</span>
              <span className="block truncate text-xs text-muted">{theme.mood}</span>
            </button>
          </li>
        );
      })}
    </ul>
  </Dialog>
);

export default ThemePicker;
