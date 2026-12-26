import React, { useState } from 'react';
import { rename, signOut } from '../services/account';
import Avatar from './Avatar';
import Dialog from './Dialog';

interface ProfileDialogProps {
  name: string;
  email: string;
  photoURL: string;
  onClose: () => void;
}

const ProfileDialog: React.FC<ProfileDialogProps> = ({ name, email, photoURL, onClose }) => {
  const [draft, setDraft] = useState(name);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<unknown>, message: string, done?: () => void) => {
    setBusy(true);
    setError('');
    try {
      await action();
      done?.();
    } catch (e) {
      console.error(message, e);
      setError(message);
      setBusy(false);
    }
  };

  return (
    <Dialog title="Your profile" onClose={onClose}>
      <div className="mb-5 flex items-center gap-4">
        <Avatar name={name} photoURL={photoURL} className="h-16 w-16 text-2xl" />
        <p className="min-w-0 truncate text-muted">{email}</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => rename(draft.trim()), 'Couldn’t save your name. Try again.', onClose);
        }}
      >
        <label className="block text-sm font-medium">
          Name
          <input
            className="field mt-1 text-base font-normal"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={50}
            required
          />
        </label>
        <button
          type="submit"
          className="primary-button mt-3 w-full"
          disabled={busy || !draft.trim() || draft.trim() === name}
        >
          Save name
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="mt-6 border-t border-line pt-4">
        {confirming ? (
          <div className="flex items-center gap-2">
            <button type="button" className="quiet-button flex-1" onClick={() => setConfirming(false)}>
              Stay
            </button>
            <button
              type="button"
              className="quiet-button flex-1 text-danger"
              disabled={busy}
              onClick={() => run(() => signOut(), 'Couldn’t log you out. Try again.')}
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
