import React, { useState } from 'react';
import { authErrorMessage, saveProfile, type User } from '../services/account';
import Dialog from './Dialog';
import UsernameField from './UsernameField';

/** Google doesn't ask for a username, so people who came that way choose one here. Closing keeps the suggestion. */
const UsernameDialog: React.FC<{ me: User }> = ({ me }) => {
  const [username, setUsername] = useState(me.username);
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (closed) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await saveProfile({ username: username.trim() });
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Dialog
      title="Pick your username"
      onClose={() => {
        setClosed(true);
        saveProfile({ username: me.username }).catch(() => undefined);
      }}
    >
      <p className="-mt-2 mb-4 text-muted">Friends use it to find you on Hike.</p>
      <form onSubmit={save} className="space-y-4">
        <UsernameField value={username} mine={me.username} onChange={setUsername} />
        {error && (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <button type="submit" className="primary-button w-full" disabled={busy || !username.trim()}>
          Save username
        </button>
      </form>
    </Dialog>
  );
};

export default UsernameDialog;
