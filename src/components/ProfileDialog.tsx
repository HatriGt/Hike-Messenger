import React, { useState } from 'react';
import { authErrorMessage, saveProfile, signOut, type User } from '../services/account';
import Avatar from './Avatar';
import Dialog from './Dialog';

interface ProfileDialogProps {
  me: User;
  dark: boolean;
  muted: boolean;
  onToggleDark: () => void;
  onToggleMuted: () => void;
  onClose: () => void;
}

const Switch: React.FC<{ label: string; on: boolean; onToggle: () => void }> = ({ label, on, onToggle }) => (
  <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="flex min-h-12 w-full items-center justify-between text-left">
    {label}
    <span className={`relative h-7 w-12 rounded-full transition-colors duration-200 ${on ? 'bg-accent' : 'bg-[color-mix(in_srgb,var(--muted)_50%,var(--surface))]'}`}>
      <span className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ease-out-expo ${on ? 'translate-x-5' : ''}`} />
    </span>
  </button>
);

const ProfileDialog: React.FC<ProfileDialogProps> = ({ me, dark, muted, onToggleDark, onToggleMuted, onClose }) => {
  const [name, setName] = useState(me.displayName);
  const [username, setUsername] = useState(me.username);
  const [phone, setPhone] = useState(me.phone);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const changed = name.trim() !== me.displayName || username.trim() !== me.username || phone.trim() !== me.phone;

  const run = async (action: () => Promise<unknown>, done?: () => void) => {
    setBusy(true);
    setError('');
    try {
      await action();
      done?.();
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Dialog title="Your profile" onClose={onClose}>
      <div className="mb-5 flex items-center gap-4">
        <Avatar name={me.displayName} photoURL={me.photoURL} className="h-16 w-16 text-2xl" />
        <p className="min-w-0 truncate text-muted">{me.email}</p>
      </div>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveProfile({ name: name.trim(), username: username.trim(), phone: phone.trim() }), onClose);
        }}
      >
        <label className="block text-sm font-medium">
          Name
          <input className="field mt-1 text-base font-normal" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} autoComplete="name" required />
        </label>
        <label className="block text-sm font-medium">
          Username
          <input
            className="field mt-1 text-base font-normal"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={21}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </label>
        <div>
          <label className="block text-sm font-medium">
            Mobile number (optional)
            <input
              className="field mt-1 text-base font-normal"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              maxLength={40}
              autoComplete="tel"
              aria-describedby="phone-hint"
            />
          </label>
          <p id="phone-hint" className="mt-1 text-sm text-muted">
            People who already have your number can find you. It’s never shown to them.
          </p>
        </div>
        <button type="submit" className="primary-button w-full" disabled={busy || !changed || !name.trim() || !username.trim()}>
          Save changes
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="mt-5 border-t border-line pt-2">
        <Switch label="Dark mode" on={dark} onToggle={onToggleDark} />
        <Switch label="Notifications and sound" on={!muted} onToggle={onToggleMuted} />
      </div>
      <div className="mt-3">
        {confirming ? (
          <div className="flex items-center gap-2">
            <button type="button" className="quiet-button flex-1" onClick={() => setConfirming(false)}>
              Stay
            </button>
            <button
              type="button"
              className="quiet-button flex-1 text-danger"
              disabled={busy}
              onClick={() => run(() => signOut())}
            >
              Yes, log out
            </button>
          </div>
        ) : (
          <button type="button" className="quiet-button w-full" onClick={() => setConfirming(true)}>
            Log out
          </button>
        )}
      </div>
    </Dialog>
  );
};

export default ProfileDialog;
