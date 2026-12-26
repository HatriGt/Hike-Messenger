import React, { useState } from 'react';
import { useNow } from '../hooks/useNow';
import { authErrorMessage, changePassword, deleteAccount } from '../services/account';
import { ApiError } from '../services/api';
import { changeSettings, contactIn } from '../services/chat';
import { live } from '../services/live';
import { formatPresence } from '../utils';
import Avatar from './Avatar';
import Dialog from './Dialog';

const reason = (error: unknown) => (error instanceof ApiError && error.code === 'wrong-password' ? 'That’s not your current password.' : authErrorMessage(error));

const Password: React.FC<{ label: string; value: string; onChange: (value: string) => void; autoComplete: string; least?: number }> = ({ label, value, onChange, autoComplete, least }) => (
  <label className="block text-sm font-medium">
    {label}
    <input type="password" className="field mt-1 text-base font-normal" value={value} onChange={(e) => onChange(e.target.value)} minLength={least} maxLength={200} autoComplete={autoComplete} required />
  </label>
);

export const PasswordDialog: React.FC<{ hasPassword: boolean; onClose: () => void; onDone: () => void }> = ({ hasPassword, onClose, onDone }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Dialog title={hasPassword ? 'Change password' : 'Set a password'} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          changePassword(current, next).then(onDone, (problem) => {
            setError(reason(problem));
            setBusy(false);
          });
        }}
      >
        {hasPassword && <Password label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />}
        <Password label="New password (8 or more characters)" value={next} onChange={setNext} autoComplete="new-password" least={8} />
        <p className="text-sm text-muted">You stay logged in here. Your other devices are logged out.</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <button type="submit" className="primary-button w-full" disabled={busy || next.length < 8 || (hasPassword && !current)}>
          {busy ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </Dialog>
  );
};

export const DeleteAccountDialog: React.FC<{ hasPassword: boolean; onClose: () => void }> = ({ hasPassword, onClose }) => {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Dialog title="Delete your account?" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          deleteAccount(password).catch((problem) => {
            setError(reason(problem));
            setBusy(false);
          });
        }}
      >
        <p className="-mt-1 text-muted">Your profile, posts and stories are gone for good, and you leave your groups. People keep the messages you sent them, from “Deleted account”.</p>
        {hasPassword && <Password label="Your password" value={password} onChange={setPassword} autoComplete="current-password" />}
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <div className="flex gap-2.5">
          <button type="button" className="quiet-button flex-1" onClick={onClose}>
            Keep it
          </button>
          <button type="submit" className="quiet-button flex-1 text-danger" disabled={busy || (hasPassword && !password)}>
            {busy ? 'Deleting…' : 'Delete account'}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export const BlockedDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const now = useNow();
  const chats = live.use((state) => state.chats);
  const contacts = live.use((state) => state.contacts);
  const [failed, setFailed] = useState(false);
  const blocked = Object.entries(chats ?? {}).filter(([, chat]) => chat.blocked);
  return (
    <Dialog title="Blocked people" onClose={onClose}>
      {blocked.length ? (
        <ul className="max-h-[60dvh] overflow-y-auto">
          {blocked.map(([id]) => {
            const person = contactIn({ contacts, found: {} }, id);
            return (
              <li key={id} className="flex min-h-[3.75rem] items-center gap-3">
                <Avatar name={person.displayName} photoURL={person.photoURL} className="h-11 w-11 text-base" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{person.displayName}</span>
                  <span className="block truncate text-sm text-muted">{person.username ? `@${person.username}` : formatPresence(person, now)}</span>
                </span>
                <button type="button" className="quiet-button min-h-11 text-sm" onClick={() => changeSettings(id, { blocked: false }).then(() => setFailed(false), () => setFailed(true))}>
                  Unblock
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-6 text-center text-muted">You haven’t blocked anyone.</p>
      )}
      {failed && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          That didn’t work. Try again.
        </p>
      )}
    </Dialog>
  );
};
