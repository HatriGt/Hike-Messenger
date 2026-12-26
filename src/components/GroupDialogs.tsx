import React, { useCallback, useState } from 'react';
import { useBack } from '../hooks/useBack';
import { useFriends } from '../hooks/useFriends';
import { addMembers, createGroup, groupError, renameGroup, setGroupPicture } from '../services/groups';
import { photoData, readPhoto } from '../services/timeline';
import type { Contact, Group } from '../types';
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

/** A group as others will see it: its picture and name, changed right where they are. */
const Portrait: React.FC<{ name: string; photo: string; focus?: boolean; onName: (name: string) => void; onPhoto: (address: string) => void; onError: (message: string) => void }> = ({ name, photo, focus, onName, onPhoto, onError }) => (
  <div className="flex flex-col items-center">
    <PhotoInput
      label={photo ? 'Change group picture' : 'Add a group picture'}
      onPhoto={(file) => readPhoto(file, 512, true).then(onPhoto, () => onError('That photo can’t be opened. Try another one.'))}
      className="flex flex-col items-center rounded-3xl"
    >
      <Avatar name={name || 'Group'} photoURL={photo} className="block h-28 w-28 rounded-full text-[2.75rem]" />
      <span className="flex min-h-11 items-center px-4 text-sm font-medium text-link">{photo ? 'Change picture' : 'Add a picture'}</span>
    </PhotoInput>
    {photo && (
      <button type="button" className="-mt-2 min-h-11 px-4 text-sm font-medium text-muted" onClick={() => onPhoto('')}>
        Remove picture
      </button>
    )}
    <input
      className="group-name w-full bg-transparent px-2 py-2 text-center text-2xl font-bold tracking-tight outline-none placeholder:font-semibold placeholder:text-muted"
      value={name}
      onChange={(e) => onName(e.target.value)}
      autoFocus={focus}
      placeholder="Name your group"
      aria-label="Group name"
      maxLength={50}
      autoComplete="off"
      required
    />
  </div>
);

/** "Neel, Tara and you", or "Neel, Tara and 4 others" when there are many. */
const together = (names: string[]) => (names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 1} others` : `${names.join(', ')} and you`);

/** First who is in it, then what it is called. */
export const NewGroup: React.FC<{ onClose: () => void; onDone: (id: string) => void }> = ({ onClose, onDone }) => {
  const friends = useFriends();
  const [picked, setPicked] = useState<string[]>([]);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState('');
  const { busy, problem, run, setError } = useTry();
  const back = useCallback(() => setNaming(false), []);
  useBack(naming, back);
  const members = picked.map((id) => friends.find((friend) => friend.id === id)).filter((friend): friend is Contact => !!friend);
  return (
    <Dialog title={naming ? 'New group' : 'Who’s in?'} onClose={onClose} onBack={naming ? back : undefined}>
      {naming ? (
        <form
          key="name"
          className="group-step step-in"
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
          <Portrait name={name} photo={photo} focus onName={setName} onPhoto={setPhoto} onError={setError} />
          <div className="my-auto flex flex-col items-center gap-2.5 py-5">
            <span className="flex -space-x-2.5">
              {members.slice(0, 6).map((friend) => (
                <Avatar key={friend.id} name={friend.displayName} photoURL={friend.photoURL} className="h-11 w-11 rounded-full text-sm ring-[3px] ring-surface" />
              ))}
            </span>
            <p className="text-center text-sm text-muted">{together(members.map(({ displayName }) => displayName.split(' ')[0]))}</p>
          </div>
          {problem}
          <button type="submit" className="primary-button w-full" disabled={busy || !name.trim() || !picked.length}>
            {busy ? 'Making the group…' : 'Create group'}
          </button>
        </form>
      ) : (
        <div key="people" className="group-step">
          <PickPeople people={friends} picked={picked} onPicked={setPicked} none={NOBODY} most={99} />
          {friends.length > 0 && (
            <button type="button" className="primary-button mt-auto w-full" disabled={!picked.length} onClick={() => setNaming(true)}>
              {picked.length > 1 ? `Next with ${picked.length} people` : 'Next'}
            </button>
          )}
        </div>
      )}
    </Dialog>
  );
};

export const AddMembers: React.FC<{ id: string; group: Group; onClose: () => void }> = ({ id, group, onClose }) => {
  const friends = useFriends().filter((friend) => !group.members.some((member) => member.id === friend.id));
  const [picked, setPicked] = useState<string[]>([]);
  const { busy, problem, run } = useTry();
  return (
    <Dialog title="Add people" onClose={onClose}>
      <PickPeople people={friends} picked={picked} onPicked={setPicked} none={group.members.length > 1 ? 'Everyone you chat with is already here.' : NOBODY} most={100 - group.members.length} />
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
        <Portrait name={name} photo={photo} onName={setName} onPhoto={setPhoto} onError={setError} />
        {problem}
        <button type="submit" className="primary-button mt-4 w-full" disabled={busy || !changed || !name.trim()}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
    </Dialog>
  );
};
