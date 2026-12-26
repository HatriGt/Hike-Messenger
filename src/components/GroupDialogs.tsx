import React, { useState } from 'react';
import { Camera } from 'lucide-react';
import { useFriends } from '../hooks/useFriends';
import { addMembers, createGroup, groupError, renameGroup, setGroupPicture } from '../services/groups';
import { photoData, readPhoto } from '../services/timeline';
import type { Group } from '../types';
import Avatar from './Avatar';
import Dialog from './Dialog';
import PhotoInput from './PhotoInput';
import PickPeople from './PickPeople';

const NOBODY = 'You can add people you already chat with. Say hi to someone first.';

/** Runs something that can fail, and keeps the button busy meanwhile. */
function useTry() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(groupError(e));
      setBusy(false);
    }
  };
  const problem = error && (
    <p role="alert" className="mt-3 text-sm font-medium text-danger">
      {error}
    </p>
  );
  return { busy, problem, run, setError };
}

const Face: React.FC<{ name: string; photo: string; onPhoto: (address: string) => void; onError: (message: string) => void }> = ({ name, photo, onPhoto, onError }) => (
  <PhotoInput
    label={photo ? 'Change group picture' : 'Add a group picture'}
    onPhoto={(file) => readPhoto(file, 512, true).then(onPhoto, () => onError('That photo can’t be opened. Try another one.'))}
    className="relative shrink-0 rounded-full"
  >
    <Avatar name={name || 'Group'} photoURL={photo} className="block h-16 w-16 rounded-full text-2xl" />
    <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white ring-2 ring-surface">
      <Camera size={15} />
    </span>
  </PhotoInput>
);

export const NewGroup: React.FC<{ onClose: () => void; onDone: (id: string) => void }> = ({ onClose, onDone }) => {
  const friends = useFriends();
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState('');
  const { busy, problem, run, setError } = useTry();
  return (
    <Dialog title="New group" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const id = await createGroup(name.trim(), picked);
            // The group is there either way. A picture can be added later.
            if (photo) await setGroupPicture(id, photoData(photo)).catch(() => undefined);
            onDone(id);
          });
        }}
      >
        <div className="mb-4 flex items-center gap-4">
          <Face name={name} photo={photo} onPhoto={setPhoto} onError={setError} />
          <label className="min-w-0 flex-1 text-sm font-medium">
            Group name
            <input className="field mt-1 text-base font-normal" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} autoComplete="off" required />
          </label>
        </div>
        <PickPeople people={friends} picked={picked} onPicked={setPicked} none={NOBODY} detail={({ username }) => `@${username}`} most={99} />
        {problem}
        <button type="submit" className="primary-button mt-4 w-full" disabled={busy || !name.trim() || !picked.length}>
          {busy ? 'Making the group…' : picked.length ? `Create group with ${picked.length}` : 'Create group'}
        </button>
      </form>
    </Dialog>
  );
};

export const AddMembers: React.FC<{ id: string; group: Group; onClose: () => void }> = ({ id, group, onClose }) => {
  const friends = useFriends().filter((friend) => !group.members.some((member) => member.id === friend.id));
  const [picked, setPicked] = useState<string[]>([]);
  const { busy, problem, run } = useTry();
  return (
    <Dialog title="Add people" onClose={onClose}>
      <PickPeople people={friends} picked={picked} onPicked={setPicked} none={group.members.length > 1 ? 'Everyone you chat with is already here.' : NOBODY} detail={({ username }) => `@${username}`} most={100 - group.members.length} />
      <p className="mt-3 text-sm text-muted">They’ll see what is said from now on, not what came before.</p>
      {problem}
      <button type="button" className="primary-button mt-4 w-full" disabled={busy || !picked.length} onClick={() => run(async () => (await addMembers(id, picked), onClose()))}>
        {busy ? 'Adding…' : 'Add'}
      </button>
    </Dialog>
  );
};

export const EditGroup: React.FC<{ id: string; group: Group; onClose: () => void }> = ({ id, group, onClose }) => {
  const [name, setName] = useState(group.name);
  const [photo, setPhoto] = useState(group.photoURL);
  const { busy, problem, run, setError } = useTry();
  const renamed = name.trim() !== group.name;
  const changed = renamed || photo !== group.photoURL;
  return (
    <Dialog title="Edit group" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            if (photo !== group.photoURL) await setGroupPicture(id, photo && photoData(photo));
            if (renamed) await renameGroup(id, name.trim());
            onClose();
          });
        }}
      >
        <div className="flex items-center gap-4">
          <Face name={name} photo={photo} onPhoto={setPhoto} onError={setError} />
          <label className="min-w-0 flex-1 text-sm font-medium">
            Group name
            <input className="field mt-1 text-base font-normal" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} autoComplete="off" required />
          </label>
        </div>
        {photo && (
          <button type="button" className="mt-1 min-h-11 text-sm font-medium text-link" onClick={() => setPhoto('')}>
            Remove picture
          </button>
        )}
        {problem}
        <button type="submit" className="primary-button mt-4 w-full" disabled={busy || !changed || !name.trim()}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
    </Dialog>
  );
};
