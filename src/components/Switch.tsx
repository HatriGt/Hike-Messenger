import React from 'react';

/** A setting that is on or off, as a whole row to tap. */
const Switch: React.FC<{ label: string; icon: React.ReactNode; on: boolean; onToggle: () => void }> = ({ label, icon, on, onToggle }) => (
  <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="group flex min-h-14 w-full items-center gap-3 text-left">
    <span className="text-muted">{icon}</span>
    <span className="flex-1">{label}</span>
    <span className={`relative h-7 w-12 rounded-full transition-colors duration-200 ${on ? 'bg-accent' : 'bg-[color-mix(in_srgb,var(--muted)_50%,var(--surface))]'}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all duration-300 ease-out-expo group-active:w-7 ${on ? 'left-[1.375rem] group-active:left-[1.125rem]' : 'left-0.5'}`} />
    </span>
  </button>
);

export default Switch;
