import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, X } from 'lucide-react';
import type { User } from '../services/account';
import { read, write } from '../hooks/usePreferences';
import { loadOlderPosts, photoData, publish, readPhoto, timeline } from '../services/timeline';
import type { Post } from '../types';
import Avatar from './Avatar';
import PostCard from './PostCard';
import Sticker from './Sticker';
import StoryViewer from './StoryViewer';

/** Opens the photo picker. */
const PhotoInput: React.FC<{
  label: string;
  disabled?: boolean;
  className: string;
  onPhoto: (file: File) => void;
  children: React.ReactNode;
}> = ({ label, disabled, className, onPhoto, children }) => (
  <label title={label} className={`${className} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-link`}>
    <input
      type="file"
      accept="image/*"
      aria-label={label}
      disabled={disabled}
      className="sr-only"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) onPhoto(file);
      }}
    />
    {children}
  </label>
);

const Timeline: React.FC<{ me: User; now: Date }> = ({ me, now }) => {
  const { posts, stories, hasOlder } = timeline.use((state) => state);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState<'post' | 'story' | null>(null);
  const [error, setError] = useState('');
  const [watching, setWatching] = useState<Post[] | null>(null);
  const [seen, setSeen] = useState(() => new Set(read('hike-stories')?.split(',')));
  const textRef = useRef<HTMLTextAreaElement>(null);
  const writing = !!text || !!photo;

  const people = new Map<string, Post[]>();
  stories.forEach((story) => people.set(story.author.id, [...(people.get(story.author.id) ?? []), story]));
  const mine = people.get(me.id);
  people.delete(me.id);
  const isNew = (list: Post[]) => list.some((story) => !seen.has(story.id));
  const friends = [...people.values()].sort((a, b) => Number(isNew(b)) - Number(isNew(a)));

  const markSeen = (story: Post) => {
    if (seen.has(story.id)) return;
    // Only remember stories that still exist.
    const next = new Set([...stories.map((s) => s.id).filter((id) => seen.has(id)), story.id]);
    setSeen(next);
    write('hike-stories', [...next].join());
  };

  const attempt = async (kind: 'post' | 'story', work: () => Promise<void>) => {
    setBusy(kind);
    setError('');
    try {
      await work();
    } catch (e) {
      console.error('Could not share:', e);
      setError(kind === 'story' ? 'Your story wasn’t shared. Try another photo.' : 'Your post wasn’t shared. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const addStory = (file: File) =>
    attempt('story', async () => publish({ photo: photoData(await readPhoto(file)), story: true }));
  const pickPhoto = (file: File) =>
    readPhoto(file).then(
      (address) => {
        setError('');
        setPhoto(address);
      },
      () => setError('That photo can’t be opened. Try another one.')
    );
  const share = () =>
    attempt('post', async () => {
      await publish({ text: text.trim(), photo: photo ? photoData(photo) : undefined });
      setText('');
      setPhoto('');
      if (textRef.current) textRef.current.style.height = '';
    });

  const storyButton = 'group flex w-[5.25rem] shrink-0 flex-col items-center gap-2 text-sm';
  const ring = (fresh: boolean) =>
    `rounded-full border-2 p-[3px] transition duration-200 ease-out-expo group-hover:scale-105 ${fresh ? 'border-accent' : 'border-transparent'}`;

  return (
    <div>
      <div className="no-scrollbar flex overflow-x-auto border-b border-line px-2.5 pb-4 pt-5" aria-label="Stories" role="group">
        <PhotoInput label="Add a story" disabled={busy === 'story'} onPhoto={addStory} className={`${storyButton} rounded-xl`}>
          <span className={`flex h-[3.625rem] w-[3.625rem] items-center justify-center rounded-full border-2 border-dashed border-accent text-accent transition group-hover:bg-soft ${busy === 'story' ? 'animate-pulse' : ''}`}>
            <Camera size={24} />
          </span>
          {busy === 'story' ? 'Sharing…' : 'Add story'}
        </PhotoInput>
        {[...(mine ? [mine] : []), ...friends].map((list) => {
          const { author } = list[0];
          return (
            <button key={author.id} type="button" className={storyButton} onClick={() => setWatching(list)}>
              <span className={ring(isNew(list))}>
                <Avatar name={author.displayName} photoURL={author.photoURL} className="block h-12 w-12 text-lg" />
              </span>
              <span className="w-full truncate px-1 text-center">{list === mine ? 'Your story' : author.displayName}</span>
            </button>
          );
        })}
      </div>

      <form
        className="px-3.5 pt-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          share();
        }}
      >
        <div className="rounded-lg bg-soft">
          <div className="flex items-start">
            <textarea
              ref={textRef}
              rows={1}
              value={text}
              maxLength={1000}
              onChange={(e) => {
                setText(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
              }}
              placeholder="What are you up to?"
              aria-label="Write a post"
              className="min-h-[3.25rem] min-w-0 flex-1 resize-none rounded-lg bg-transparent px-4 py-3.5 placeholder:text-muted"
            />
            <PhotoInput label="Add a photo" onPhoto={pickPhoto} className="icon-button m-1">
              <ImageIcon size={24} />
            </PhotoInput>
          </div>
          {photo && (
            <div className="relative px-3 pb-3">
              <img src={photo} alt="The photo you’re about to post" className="max-h-64 w-full rounded-lg object-cover" />
              <button
                type="button"
                onClick={() => setPhoto('')}
                aria-label="Remove photo"
                className="absolute right-5 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white"
              >
                <X size={18} />
              </button>
            </div>
          )}
        </div>
        {writing && (
          <div className="pop-in mt-3 flex items-center gap-3">
            <p className="flex-1 text-sm text-muted">Only people you’ve messaged can see this.</p>
            <button type="submit" className="primary-button min-h-11" disabled={!!busy || (!text.trim() && !photo)}>
              {busy === 'post' ? 'Posting…' : 'Post'}
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}
      </form>

      {!posts ? (
        <div className="animate-pulse space-y-4 p-5" role="status" aria-label="Loading posts">
          <div className="h-10 w-1/2 rounded-full bg-soft" />
          <div className="h-48 rounded-lg bg-soft" />
        </div>
      ) : posts.length ? (
        <>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} myUid={me.id} now={now} />
          ))}
          {hasOlder && (
            <div className="p-5 text-center">
              <button
                type="button"
                className="quiet-button"
                onClick={() => loadOlderPosts().catch(() => setError('Older posts didn’t load. Try again.'))}
              >
                Load older posts
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center gap-3 px-8 py-10 text-center text-muted">
          <Sticker id="chill" play className="h-36 w-36" />
          <p>It’s quiet here. Share a photo or a thought, and friends you’ve messaged will see it.</p>
        </div>
      )}

      {watching && (
        <StoryViewer
          stories={watching}
          mine={watching[0].author.id === me.id}
          now={now}
          onSeen={markSeen}
          onClose={() => setWatching(null)}
        />
      )}
    </div>
  );
};

export default Timeline;
