import React, { useCallback, useState } from 'react';
import { ArrowLeft, Ban, Bell, CheckCheck, ChevronRight, Download, Eye, Gauge, KeyRound, LogOut, Mail, Moon, Music2, Star, UserX } from 'lucide-react';
import { useBack } from '../hooks/useBack';
import { useDarkTop } from '../hooks/useDarkTop';
import { isApp } from '../phone/is';
import { authErrorMessage, removePicture, saveProfile, setPicture, signOut, type User } from '../services/account';
import { totalBlocked } from '../services/chat';
import { live } from '../services/live';
import { askForPush, push } from '../services/push';
import { chooseTone, TONES, tone, type Tone } from '../services/sounds';
import { photoData, readPhoto } from '../services/timeline';
import { install, installApp, needsHomeScreen } from '../install';
import { BlockedDialog, DeleteAccountDialog, PasswordDialog } from './AccountDialogs';
import Avatar from './Avatar';
import Dialog from './Dialog';
import { StarredDialog } from './MessageDialogs';
import PhotoInput from './PhotoInput';
import Switch from './Switch';
import { callSaver, setCallSaver, type Saver } from '../services/calls';
import UsernameField from './UsernameField';

interface ProfilePageProps {
  me: User;
  dark: boolean;
  muted: boolean;
  onToggleDark: () => void;
  onToggleMuted: () => void;
  onClose: () => void;
  onOpenChat: (id: string, messageId?: string) => void;
}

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
      </div>
      <h2 className="mt-3 max-w-full truncate px-4 text-2xl font-bold tracking-tight">{me.displayName}</h2>
      <p className="text-muted">@{me.username}</p>
      <div className="mt-1 flex">
        <PhotoInput label={me.photoURL ? 'Change picture' : 'Add a picture'} onPhoto={pick} disabled={busy} className="flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-link">
          {busy ? 'Saving…' : me.photoURL ? 'Change picture' : 'Add a picture'}
        </PhotoInput>
        {me.photoURL && !busy && (
          <button type="button" onClick={() => run('', removePicture)} className="min-h-11 rounded-full px-4 text-sm font-medium text-muted">
            Remove
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

/** Each tap goes to the next one. */
const SAVERS: Record<Saver, string> = { auto: 'On mobile data', on: 'Always', off: 'Never' };
const NEXT_SAVER: Record<Saver, Saver> = { auto: 'on', on: 'off', off: 'auto' };

const Row: React.FC<{ label: string; icon: React.ReactNode; value?: string | number; danger?: boolean; onClick: () => void }> = ({ label, icon, value, danger, onClick }) => (
  <button type="button" onClick={onClick} className={`flex min-h-14 w-full items-center gap-3 text-left ${danger ? 'text-danger' : ''}`}>
    <span className={danger ? '' : 'text-muted'}>{icon}</span>
    <span className="flex-1">{label}</span>
    {value !== undefined && <span className="tabular-nums text-muted">{value}</span>}
    {!danger && <ChevronRight size={19} aria-hidden className="text-muted" />}
  </button>
);

const SoundDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const chosen = tone.use((state) => state.name);
  return (
    <Dialog title="Message sound" onClose={onClose}>
      <p className="-mt-1 text-muted">Tap one to hear it.</p>
      <fieldset className="mt-2 divide-y divide-line">
        <legend className="sr-only">Message sound</legend>
        {(Object.keys(TONES) as Tone[]).map((name) => (
          <label key={name} className="flex min-h-14 cursor-pointer items-center gap-3">
            {/* A click, because the chosen one can be heard again too. */}
            <input type="radio" name="tone" className="h-5 w-5 accent-[var(--link)]" checked={chosen === name} onChange={() => undefined} onClick={() => chooseTone(name)} />
            <span className={chosen === name ? 'font-semibold' : ''}>{TONES[name]}</span>
          </label>
        ))}
      </fieldset>
    </Dialog>
  );
};

/** Takes the place of the home screen, so on a computer the open chat stays next to it. */
const ProfilePage: React.FC<ProfilePageProps> = ({ me, dark, muted, onToggleDark, onToggleMuted, onClose, onOpenChat }) => {
  const [name, setName] = useState(me.displayName);
  const [username, setUsername] = useState(me.username);
  const [phone, setPhone] = useState(me.phone);
  const [about, setAbout] = useState(me.about);
  const [dialog, setDialog] = useState<'starred' | 'blocked' | 'sound' | 'password' | 'delete' | null>(null);
  const [note, setNote] = useState('');
  const closeDialog = useCallback(() => setDialog(null), []);
  const starred = live.use((state) => state.starred.size);
  const blocked = live.use((state) => totalBlocked(state.chats));
  const ringsWith = tone.use((state) => state.name);
  const saver = callSaver.use((state) => state.when);
  const permission = push.use((state) => state.permission);
  const offer = install.use((state) => state.offer);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const changed = name.trim() !== me.displayName || username.trim() !== me.username || phone.trim() !== me.phone || about.trim() !== me.about;
  useBack(true, onClose);
  useDarkTop();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await saveProfile({ name: name.trim(), username: username.trim(), phone: phone.trim(), about: about.trim() });
      // The server tidies these up a little.
      setName(user.displayName);
      setUsername(user.username);
      setPhone(user.phone);
      setAbout(user.about);
      setSaved(true);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const setPrivacy = (change: { hideSeen?: boolean; hideRead?: boolean }) => {
    setNote('');
    saveProfile(change).catch((e) => setNote(authErrorMessage(e)));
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
            <label className="block text-sm font-medium">
              About (optional)
              <input className="field mt-1 text-base font-normal" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={140} autoComplete="off" placeholder="A few words about you" />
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

          <div className="mt-6 border-y border-line">
            <Row label="Starred messages" icon={<Star size={20} />} value={starred || undefined} onClick={() => setDialog('starred')} />
          </div>

          <h2 className="mt-8 text-lg font-semibold">Settings</h2>
          <div className="mt-1 divide-y divide-line">
            <Switch label="Dark mode" icon={<Moon size={20} />} on={dark} onToggle={onToggleDark} />
            <Switch label="Notifications and sound" icon={<Bell size={20} />} on={!muted} onToggle={onToggleMuted} />
            {!muted && <Row label="Message sound" icon={<Music2 size={20} />} value={TONES[ringsWith]} onClick={() => setDialog('sound')} />}
            <Row label="Calls use less data" icon={<Gauge size={20} />} value={SAVERS[saver]} onClick={() => setCallSaver(NEXT_SAVER[saver])} />
            {!muted && permission === 'default' && <Row label="Get messages while Hike is closed" icon={<Bell size={20} />} onClick={() => askForPush().catch(() => undefined)} />}
            {!muted && permission === 'denied' && <p className="py-3 text-sm text-muted">{isApp ? 'Your phone blocks notifications from Hike. You can allow them in its settings.' : 'Your browser blocks notifications from Hike. You can allow them in its settings for this site.'}</p>}
            {offer && <Row label="Install Hike on this device" icon={<Download size={20} />} onClick={() => installApp()} />}
            {needsHomeScreen() && <p className="py-3 text-sm text-muted">To get messages while Hike is closed, tap Share in Safari, then Add to Home Screen, and open Hike from there.</p>}
          </div>

          <h2 className="mt-8 text-lg font-semibold">Privacy</h2>
          <div className="mt-1 divide-y divide-line">
            <Switch label="Show when I was last here" icon={<Eye size={20} />} on={!me.hideSeen} onToggle={() => setPrivacy({ hideSeen: !me.hideSeen })} />
            <Switch label="Show when I’ve read a message" icon={<CheckCheck size={20} />} on={!me.hideRead} onToggle={() => setPrivacy({ hideRead: !me.hideRead })} />
            <Row label="Blocked people" icon={<Ban size={20} />} value={blocked || undefined} onClick={() => setDialog('blocked')} />
          </div>

          <h2 className="mt-8 text-lg font-semibold">Account</h2>
          <div className="mt-1 divide-y divide-line">
            <p className="flex min-h-14 items-center gap-3">
              <Mail size={20} className="shrink-0 text-muted" />
              <span className="shrink-0">Email</span>
              <span className="min-w-0 flex-1 truncate text-right text-muted">{me.email}</span>
            </p>
            <Row label={me.hasPassword ? 'Change password' : 'Set a password'} icon={<KeyRound size={20} />} onClick={() => setDialog('password')} />
            <Row label="Delete account" danger icon={<UserX size={20} />} onClick={() => setDialog('delete')} />
          </div>

          {note && (
            <p role="status" className="mt-3 text-sm font-medium">
              {note}
            </p>
          )}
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

      {dialog === 'starred' && (
        <StarredDialog
          myUid={me.id}
          onClose={closeDialog}
          onOpen={(contactId, messageId) => {
            closeDialog();
            onOpenChat(contactId, messageId);
          }}
        />
      )}
      {dialog === 'blocked' && <BlockedDialog onClose={closeDialog} />}
      {dialog === 'sound' && <SoundDialog onClose={closeDialog} />}
      {dialog === 'delete' && <DeleteAccountDialog hasPassword={me.hasPassword} onClose={closeDialog} />}
      {dialog === 'password' && (
        <PasswordDialog
          hasPassword={me.hasPassword}
          onClose={closeDialog}
          onDone={() => {
            closeDialog();
            setNote('Your password is changed.');
          }}
        />
      )}
    </section>
  );
};

export default ProfilePage;
