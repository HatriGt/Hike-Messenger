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

/** The mountains Hike is named for, along the top of the pass. */
const PassScene: React.FC = () => (
  <svg aria-hidden viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
    <defs>
      <linearGradient id="pass-sky" x2="0" y2="1">
        <stop stopColor="#00a3f2" />
        <stop offset="1" stopColor="#6fd8ff" />
      </linearGradient>
    </defs>
    <rect width="400" height="120" fill="url(#pass-sky)" />
    <circle cx="178" cy="28" r="26" fill="#fff6c4" opacity=".3" />
    <circle cx="178" cy="28" r="13" fill="#fff6c4" />
    <path d="M36 44a8 8 0 0 1 1-16 11.500 11.500 0 0 1 22-2 7 7 0 0 1 10 5 4.600 4.600 0 0 1-1 13Z" fill="#fff" opacity=".85" />
    <path d="M0 120V92l40-34 30 20 46-58 34 36 32-28 44 44 40-30 36 34 34-22 64 40v26Z" fill="#7ad0ff" />
    <path d="m116 20 15 19-9-3-6 8-7-8-8 4ZM226 42l13 13-8-2-5 6-6-6-6 3Z" fill="#fff" />
    <path d="M0 120V96c50-26 96-22 146-2 60-30 120-28 170 0 34-14 60-12 84-4v30Z" fill="#339fee" />
    <path d="M0 120v-12c80-18 150-10 220-2s120 0 180-10v24Z" fill="#147fd6" />
    <path d="M150 120c10-10 50-8 44-18s30-14 62-20" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeDasharray="1 6" strokeLinecap="round" />
  </svg>
);

/** One fact on the stub of the pass. */
const Fact: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div className="min-w-0 flex-1">
    <dt className="truncate text-[0.6875rem] font-semibold uppercase tracking-[0.09em] text-muted">{label}</dt>
    <dd className="mt-0.5 truncate font-semibold tabular-nums">{value}</dd>
  </div>
);

/** Who you are on Hike, as a pass with a stub to tear off. */
const Pass: React.FC<{ me: User; facts: [string, string | number][] }> = ({ me, facts }) => {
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
    <div className="hike-pass mx-4 text-ink">
      <div className="rounded-b-2xl rounded-t-3xl bg-surface">
        <div className="relative h-24 overflow-hidden rounded-t-3xl">
          <PassScene />
          <span className="absolute right-4 top-3 text-[0.6875rem] font-bold tracking-[0.16em] text-white [text-shadow:0_1px_6px_rgb(0_60_130/0.45)]">HIKE PASS</span>
        </div>
        <div className="px-4 pb-4">
          <div className="flex items-end justify-between gap-2">
            <div className="my-face relative -mt-10">
              <Avatar name={me.displayName} photoURL={saving ?? me.photoURL} className={`block h-20 w-20 rounded-full text-3xl ring-4 ring-surface transition-opacity ${busy ? 'opacity-60' : ''}`} />
            </div>
            <div className="-mr-2 flex">
              {me.photoURL && !busy && (
                <button type="button" onClick={() => run('', removePicture)} className="min-h-11 rounded-full px-2.5 text-sm font-medium text-muted">
                  Remove
                </button>
              )}
              <PhotoInput label={me.photoURL ? 'Change picture' : 'Add a picture'} onPhoto={pick} disabled={busy} className="flex min-h-11 items-center rounded-full px-2.5 text-sm font-medium text-link">
                {busy ? 'Saving…' : me.photoURL ? 'Change picture' : 'Add a picture'}
              </PhotoInput>
            </div>
          </div>
          <h2 className="mt-1.5 text-2xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">{me.displayName}</h2>
          <p className="text-muted">@{me.username}</p>
          {me.about && <p className="mt-2 [overflow-wrap:anywhere]">{me.about}</p>}
          {error && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              {error}
            </p>
          )}
        </div>
      </div>
      {/* Two rounded pieces that touch: the gaps at both ends are where the stub tears off. */}
      <div className="relative rounded-b-3xl rounded-t-2xl bg-surface px-4 pb-4 pt-3.5">
        <span aria-hidden className="absolute inset-x-4 top-0 border-t-2 border-dashed border-line" />
        <dl className="flex gap-3">
          {facts.map(([label, value]) => (
            <Fact key={label} label={label} value={value} />
          ))}
        </dl>
      </div>
    </div>
  );
};

type Detail = 'name' | 'about' | 'username' | 'phone';
const DETAILS: Record<Detail, string> = { name: 'Your name', about: 'About you', username: 'Your username', phone: 'Your mobile number' };

/** Changes one thing about you. */
const DetailDialog: React.FC<{ detail: Detail; me: User; onClose: () => void }> = ({ detail, me, onClose }) => {
  const before = detail === 'name' ? me.displayName : me[detail];
  const [value, setValue] = useState(before);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const wanted = value.trim();
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await saveProfile({ [detail]: wanted });
      onClose();
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  };
  return (
    <Dialog title={DETAILS[detail]} onClose={onClose}>
      <form className="space-y-4" onSubmit={save}>
        {detail === 'name' && <input aria-label="Name" autoFocus className="field" value={value} onChange={(e) => setValue(e.target.value)} maxLength={50} autoComplete="name" required />}
        {detail === 'about' && (
          <div>
            <input aria-label="About" autoFocus className="field" value={value} onChange={(e) => setValue(e.target.value)} maxLength={140} autoComplete="off" placeholder="A few words about you" />
            <p className="mt-1 text-sm text-muted">People you chat with see this on your page.</p>
          </div>
        )}
        {detail === 'username' && <UsernameField value={value} mine={me.username} onChange={setValue} />}
        {detail === 'phone' && (
          <div>
            <input aria-label="Mobile number" autoFocus className="field" type="tel" value={value} onChange={(e) => setValue(e.target.value)} placeholder="+91 98765 43210" maxLength={40} autoComplete="tel" />
            <p className="mt-1 text-sm text-muted">People who already have your number can find you. It’s never shown to them.</p>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <button type="submit" className="primary-button w-full" disabled={busy || wanted === before || ((detail === 'name' || detail === 'username') && !wanted)}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
    </Dialog>
  );
};

/** Each tap goes to the next one. */
const SAVERS: Record<Saver, string> = { auto: 'On mobile data', on: 'Always', off: 'Never' };
const NEXT_SAVER: Record<Saver, Saver> = { auto: 'on', on: 'off', off: 'auto' };

const Row: React.FC<{ label: string; icon?: React.ReactNode; value?: string | number; danger?: boolean; onClick: () => void }> = ({ label, icon, value, danger, onClick }) => (
  <button type="button" onClick={onClick} className={`flex min-h-14 w-full items-center gap-3 text-left ${danger ? 'text-danger' : ''}`}>
    {icon && <span className={danger ? '' : 'text-muted'}>{icon}</span>}
    <span className={icon ? 'flex-1' : 'shrink-0'}>{label}</span>
    {value !== undefined && <span className={`tabular-nums text-muted ${icon ? '' : 'min-w-0 flex-1 truncate text-right'}`}>{value}</span>}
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
  const [dialog, setDialog] = useState<'starred' | 'blocked' | 'sound' | 'password' | 'delete' | Detail | null>(null);
  const [note, setNote] = useState('');
  const closeDialog = useCallback(() => setDialog(null), []);
  const starred = live.use((state) => state.starred.size);
  const blocked = live.use((state) => totalBlocked(state.chats));
  const chats = live.use((state) => Object.values(state.chats ?? {}).filter(({ messages }) => messages.length).length);
  const ringsWith = tone.use((state) => state.name);
  const saver = callSaver.use((state) => state.when);
  const permission = push.use((state) => state.permission);
  const offer = install.use((state) => state.offer);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  useBack(true, onClose);
  useDarkTop();
  const joined = me.joined && new Date(me.joined).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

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
      <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
        <Pass me={me} facts={[['Chats', chats], ['Starred', starred], ...(joined ? [['On Hike since', joined] as [string, string]] : [])]} />
        <div className="mt-5 flex-1 rounded-t-3xl bg-surface px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-2 text-ink">
          <div className="divide-y divide-line">
            <Row label="Name" value={me.displayName} onClick={() => setDialog('name')} />
            <Row label="About" value={me.about || 'Add'} onClick={() => setDialog('about')} />
            <Row label="Username" value={`@${me.username}`} onClick={() => setDialog('username')} />
            <Row label="Mobile" value={me.phone || 'Add'} onClick={() => setDialog('phone')} />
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
          {error && (
            <p role="alert" className="mt-3 text-sm font-medium text-danger">
              {error}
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
      {(dialog === 'name' || dialog === 'about' || dialog === 'username' || dialog === 'phone') && <DetailDialog detail={dialog} me={me} onClose={closeDialog} />}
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
