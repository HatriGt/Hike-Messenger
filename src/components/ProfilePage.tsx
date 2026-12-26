import React, { useState } from 'react';
import { ArrowLeft, Bell, Camera, LogOut, Mail, Moon } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { authErrorMessage, removePicture, saveProfile, setPicture, signOut, type User } from '../services/account';
import { photoData, readPhoto } from '../services/timeline';
import Avatar from './Avatar';
import PhotoInput from './PhotoInput';
import UsernameField from './UsernameField';

interface ProfilePageProps {
  me: User;
  dark: boolean;
  muted: boolean;
  onToggleDark: () => void;
  onToggleMuted: () => void;
  onClose: () => void;
}

const Switch: React.FC<{ label: string; icon: React.ReactNode; on: boolean; onToggle: () => void }> = ({ label, icon, on, onToggle }) => (
  <button type="button" role="switch" aria-checked={on} onClick={onToggle} className="group flex min-h-14 w-full items-center gap-3 text-left">
    <span className="text-muted">{icon}</span>
    <span className="flex-1">{label}</span>
    <span className={`relative h-7 w-12 rounded-full transition-colors duration-200 ${on ? 'bg-accent' : 'bg-[color-mix(in_srgb,var(--muted)_50%,var(--surface))]'}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all duration-300 ease-out-expo group-active:w-7 ${on ? 'left-[1.375rem] group-active:left-[1.125rem]' : 'left-0.5'}`} />
    </span>
  </button>
);

const Picture: React.FC<{ me: User }> = ({ me }) => {
  /** The new picture, shown while it is being saved. */
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const run = async (preview: string, action: () => Promise<void>) => {
    setSaving(preview);
    setError('');
    try {
      await action();
    } catch (e) {
      console.error('Could not change picture:', e);
      setError('Your picture wasn’t changed. Try again.');
    } finally {
      setSaving(null);
    }
  };
  const pick = async (file: File) => {
    let address;
    try {
      address = await readPhoto(file, 512, true);
    } catch {
      return setError('That photo can’t be opened. Try another one.');
    }
    await run(address, () => setPicture(photoData(address)));
  };
  const busy = saving !== null;

  return (
    <div className="flex flex-col items-center">
      <div className="my-face relative">
        <Avatar name={me.displayName} photoURL={saving ?? me.photoURL} className={`block h-32 w-32 rounded-full text-5xl shadow-card ring-4 ring-surface transition-opacity ${busy ? 'opacity-60' : ''}`} />
        <PhotoInput
          label={me.photoURL ? 'Change picture' : 'Add a picture'}
          onPhoto={pick}
          disabled={busy}
          className="absolute -bottom-0.5 -right-0.5 flex h-11 w-11 items-center justify-center rounded-full bg-accent text-white ring-4 ring-surface transition duration-200 ease-out-expo hover:brightness-110 active:scale-90"
        >
          <Camera size={20} />
        </PhotoInput>
      </div>
      <h2 className="mt-3 max-w-full truncate px-4 text-2xl font-bold tracking-tight">{me.displayName}</h2>
      <p className="text-muted">@{me.username}</p>
      {(me.photoURL || busy) && (
        <button type="button" disabled={busy} onClick={() => run('', removePicture)} className="mt-1 min-h-11 px-4 text-sm font-medium text-link disabled:text-muted">
          {busy ? 'Saving…' : 'Remove picture'}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

/** Takes the place of the home screen, so on a computer the open chat stays next to it. */
const ProfilePage: React.FC<ProfilePageProps> = ({ me, dark, muted, onToggleDark, onToggleMuted, onClose }) => {
  const [name, setName] = useState(me.displayName);
  const [username, setUsername] = useState(me.username);
  const [phone, setPhone] = useState(me.phone);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const changed = name.trim() !== me.displayName || username.trim() !== me.username || phone.trim() !== me.phone;
  useBack(true, onClose);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await saveProfile({ name: name.trim(), username: username.trim(), phone: phone.trim() });
      // The server tidies these up a little.
      setName(user.displayName);
      setUsername(user.username);
      setPhone(user.phone);
      setSaved(true);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const leave = () => {
    setBusy(true);
    signOut().catch((e) => {
      setError(authErrorMessage(e));
      setBusy(false);
    });
  };

  return (
    <section aria-label="Your profile" className="brand-sky relative flex h-full w-full shrink-0 flex-col md:w-[26rem]">
      <header className="flex min-h-[4.25rem] shrink-0 items-center gap-1 px-2 pt-[env(safe-area-inset-top)]">
        <button type="button" className="brand-button" onClick={onClose} aria-label="Back">
          <ArrowLeft size={23} />
        </button>
        <h1 className="text-lg font-semibold">Profile</h1>
      </header>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* The sheet scrolls together with the picture that sits on its edge. */}
        <div className="mt-[4.5rem] min-h-[calc(100%-4.5rem)] rounded-t-3xl bg-surface px-5 shadow-[0_2px_0_var(--surface)] pb-[max(2rem,env(safe-area-inset-bottom))] text-ink">
          <div className="-translate-y-16">
            <Picture me={me} />
          </div>

          <form className="-mt-11 space-y-4" onChange={() => setSaved(false)} onSubmit={save}>
            <label className="block text-sm font-medium">
              Name
              <input className="field mt-1 text-base font-normal" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} autoComplete="name" required />
            </label>
            <UsernameField value={username} mine={me.username} onChange={setUsername} />
            <div>
              <label className="block text-sm font-medium">
                Mobile number (optional)
                <input className="field mt-1 text-base font-normal" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" maxLength={40} autoComplete="tel" aria-describedby="phone-hint" />
              </label>
              <p id="phone-hint" className="mt-1 text-sm text-muted">
                People who already have your number can find you. It’s never shown to them.
              </p>
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            )}
            <button type="submit" className="primary-button w-full" disabled={busy || !changed || !name.trim() || !username.trim()}>
              {busy ? 'Saving…' : saved && !changed ? 'Saved' : 'Save changes'}
            </button>
          </form>

          <h2 className="mt-8 text-lg font-semibold">Settings</h2>
          <div className="mt-1 divide-y divide-line">
            <Switch label="Dark mode" icon={<Moon size={20} />} on={dark} onToggle={onToggleDark} />
            <Switch label="Notifications and sound" icon={<Bell size={20} />} on={!muted} onToggle={onToggleMuted} />
            <p className="flex min-h-14 items-center gap-3">
              <Mail size={20} className="shrink-0 text-muted" />
              <span className="shrink-0">Email</span>
              <span className="min-w-0 flex-1 truncate text-right text-muted">{me.email}</span>
            </p>
          </div>

          <div className="mt-5">
            {confirming ? (
              <div className="flex items-center gap-2">
                <button type="button" className="quiet-button flex-1" onClick={() => setConfirming(false)}>
                  Stay
                </button>
                <button type="button" className="quiet-button flex-1 text-danger" disabled={busy} onClick={leave}>
                  Yes, log out
                </button>
              </div>
            ) : (
              <button type="button" className="quiet-button w-full" onClick={() => setConfirming(true)}>
                <LogOut size={18} /> Log out
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProfilePage;
