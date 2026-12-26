import React, { memo, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, PenLine, Plus, X } from 'lucide-react';
import { useNow } from '../hooks/useNow';
import type { User } from '../services/account';
import { loadOlderPosts, photoData, publish, readPhoto, timeline } from '../services/timeline';
import type { StickerId } from '../stickers';
import { STORY_STYLES } from '../stories';
import type { Post, StoryStyle } from '../types';
import { formatListTime } from '../utils';
import Avatar from './Avatar';
import PhotoInput from './PhotoInput';
import PostCard from './PostCard';
import Sticker from './Sticker';
import StoryComposer from './StoryComposer';
import StoryViewer from './StoryViewer';

/** One arc for each story: bright while it's new, grey once seen. */
const Ring: React.FC<{ stories: Post[] }> = ({ stories }) => {
  const count = stories.length;
  const gap = count > 1 ? Math.min(3.5, 40 / count) : 0;
  return (
    <svg viewBox="0 0 80 80" aria-hidden className="absolute inset-0 h-full w-full -rotate-90">
      {stories.map((story, i) => (
        <circle
          key={story.id}
          cx="40"
          cy="40"
          r="38"
          fill="none"
          pathLength="100"
          stroke={story.seen ? 'var(--ring-seen)' : 'url(#story-ring)'}
          strokeWidth={story.seen ? 2 : 3.5}
          strokeLinecap={count > 1 ? 'round' : 'butt'}
          strokeDasharray={count > 1 ? `${100 / count - gap} ${100 - 100 / count + gap}` : undefined}
          strokeDashoffset={-(i * 100) / count - gap / 2}
        />
      ))}
    </svg>
  );
};

const CIRCLE = 'relative flex h-[4.75rem] w-[4.75rem] items-center justify-center rounded-full transition duration-200 ease-out-expo group-active:scale-90';
const ITEM = 'group w-[4.75rem] text-center text-[0.8125rem] outline-offset-4';

const StoryCircle: React.FC<{ stories: Post[]; onOpen: () => void }> = ({ stories, onOpen }) => {
  const now = useNow();
  const { author, at } = stories[stories.length - 1];
  const fresh = stories.some((story) => !story.seen);
  return (
    <button type="button" onClick={onOpen} aria-label={`${author.displayName}’s story, ${fresh ? 'new' : 'seen'}, ${formatListTime(at, now)}`} className={ITEM}>
      <span className={CIRCLE}>
        <Ring stories={stories} />
        <Avatar name={author.displayName} photoURL={author.photoURL} className="block h-16 w-16 text-xl" />
      </span>
      <span className={`mt-1.5 block truncate ${fresh ? 'font-semibold' : 'text-muted'}`}>{author.displayName.split(' ')[0]}</span>
    </button>
  );
};

/** Opens my stories, or starts the first one. The plus always adds another. */
const MyStory: React.FC<{ me: User; stories?: Post[]; onOpen: () => void; onAdd: () => void }> = ({ me, stories, onOpen, onAdd }) => (
  <div className="relative">
    <button type="button" onClick={stories ? onOpen : onAdd} aria-label={stories ? 'Open your story' : 'Add to your story'} className={ITEM}>
      <span className={CIRCLE}>
        {stories && <Ring stories={stories.map((story) => ({ ...story, seen: false }))} />}
        <Avatar name={me.displayName} photoURL={me.photoURL} className={`block text-xl ${stories ? 'h-16 w-16' : 'h-[4.5rem] w-[4.5rem]'}`} />
      </span>
      <span className="mt-1.5 block truncate font-medium">Your story</span>
    </button>
    <button type="button" onClick={onAdd} tabIndex={stories ? 0 : -1} aria-label="Add another story" aria-hidden={!stories} className="absolute right-[-0.625rem] top-[2.625rem] flex h-11 w-11 items-center justify-center transition duration-200 ease-out-expo active:scale-90">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white ring-[3px] ring-surface">
        <Plus size={17} strokeWidth={3} />
      </span>
    </button>
  </div>
);

const SCENES: { sticker: StickerId; sky: StoryStyle; place: string; delay: string }[] = [
  { sticker: 'morningcup', sky: 'sunset', place: 'left-[4%] top-11 -rotate-[10deg]', delay: '-1.5s' },
  { sticker: 'hiballoon', sky: 'mint', place: 'right-[4%] top-11 rotate-[10deg]', delay: '-3s' },
  { sticker: 'soexcited', sky: 'candy', place: 'left-1/2 top-6 -ml-[3.875rem] z-[1] scale-110', delay: '0s' },
];

/** What a new person sees: a taste of what their friends will share. */
const FirstPost: React.FC<{ onStory: () => void; onWrite: () => void }> = ({ onStory, onWrite }) => (
  <section aria-label="Nothing posted yet" className="brand-sky relative m-4 overflow-hidden rounded-3xl pb-6 text-center shadow-card">
    <div aria-hidden className="relative mx-auto h-60 max-w-sm">
      {SCENES.map(({ sticker, sky, place, delay }) => (
        <div key={sticker} className={`absolute ${place}`}>
          <div className="snap-shot w-[7.75rem] rounded-xl bg-white p-1.5 pb-4 shadow-lift" style={{ animationDelay: delay }}>
            <div className="flex aspect-square items-center justify-center rounded-lg" style={{ background: STORY_STYLES[sky].background }}>
              <Sticker id={sticker} bare play className="h-24 w-24" />
            </div>
          </div>
        </div>
      ))}
    </div>
    <h2 className="text-balance px-6 text-[1.625rem] font-bold leading-tight tracking-tight">Be the first to share something</h2>
    <p className="mx-auto mt-2 max-w-[19rem] text-balance px-2">Chai breaks, match days, random thoughts. Your friends see them here.</p>
    <div className="mt-5 flex flex-wrap justify-center gap-2.5 px-4">
      <button type="button" onClick={onStory} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 font-semibold text-[#0b63c9] transition duration-200 ease-out-expo active:scale-95">
        <Camera size={19} /> Add a story
      </button>
      <button type="button" onClick={onWrite} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#06336b]/40 px-5 font-semibold text-white transition duration-200 ease-out-expo active:scale-95">
        <PenLine size={18} /> Write a post
      </button>
    </div>
  </section>
);

const PostForm: React.FC<{ me: User; textRef: React.RefObject<HTMLTextAreaElement> }> = ({ me, textRef }) => {
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pickPhoto = (file: File) =>
    readPhoto(file).then(
      (address) => {
        setError('');
        setPhoto(address);
      },
      () => setError('That photo can’t be opened. Try another one.')
    );
  const share = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await publish({ text: text.trim(), photo: photo ? photoData(photo) : undefined });
      setText('');
      setPhoto('');
      if (textRef.current) textRef.current.style.height = '';
    } catch (e) {
      console.error('Could not share:', e);
      setError('Your post wasn’t shared. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="border-b border-line px-4 pb-4" onSubmit={share}>
      <div className="flex items-start gap-3">
        <Avatar name={me.displayName} photoURL={me.photoURL} className="mt-1 h-10 w-10 text-sm" />
        <div className="min-w-0 flex-1 rounded-3xl bg-soft">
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
              placeholder={`What’s new, ${me.displayName.split(' ')[0]}?`}
              aria-label="Write a post"
              className="min-h-12 min-w-0 flex-1 resize-none rounded-3xl bg-transparent px-4 py-3 leading-snug placeholder:text-muted"
            />
            <PhotoInput label="Add a photo" onPhoto={pickPhoto} className="icon-button m-0.5">
              <ImageIcon size={22} />
            </PhotoInput>
          </div>
          {photo && (
            <div className="relative px-2 pb-2">
              <img src={photo} alt="The photo you’re about to post" className="max-h-64 w-full rounded-2xl object-cover" />
              <button type="button" onClick={() => setPhoto('')} aria-label="Remove photo" className="absolute right-4 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white">
                <X size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
      {(text || photo) && (
        <div className="pop-in mt-3 flex items-center gap-3">
          <p className="flex-1 text-sm text-muted">Only people you’ve chatted with can see this.</p>
          <button type="submit" className="primary-button min-h-11" disabled={busy || (!text.trim() && !photo)}>
            {busy ? 'Posting…' : 'Post'}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </form>
  );
};

const Timeline: React.FC<{ me: User }> = ({ me }) => {
  const { posts, stories, hasOlder } = timeline.use((state) => state);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  /** The stories as they were when the viewer opened, so that they don't move around under it. */
  const [watching, setWatching] = useState<{ people: Post[][]; start: number } | null>(null);

  const byPerson = new Map<string, Post[]>();
  stories.forEach((story) => byPerson.set(story.author.id, [...(byPerson.get(story.author.id) ?? []), story]));
  const mine = byPerson.get(me.id);
  byPerson.delete(me.id);
  const isNew = (list: Post[]) => list.some((story) => !story.seen);
  const friends = [...byPerson.values()].sort((a, b) => Number(isNew(b)) - Number(isNew(a)));

  return (
    <div className="pb-6">
      <section aria-label="Stories" className="pt-4">
        <h2 className="px-4 text-lg font-semibold">Stories</h2>
        {/* Shared by every ring below. */}
        <svg aria-hidden className="absolute h-0 w-0">
          <linearGradient id="story-ring" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#00c6ff" />
            <stop offset=".55" stopColor="#00a8ff" />
            <stop offset="1" stopColor="#a23df0" />
          </linearGradient>
        </svg>
        <ul className="no-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-4 pt-3">
          <li className="shrink-0">
            <MyStory me={me} stories={mine} onAdd={() => setAdding(true)} onOpen={() => mine && setWatching({ people: [mine], start: 0 })} />
          </li>
          {friends.map((list, i) => (
            <li key={list[0].author.id} className="shrink-0">
              <StoryCircle stories={list} onOpen={() => setWatching({ people: friends, start: i })} />
            </li>
          ))}
        </ul>
      </section>

      <PostForm me={me} textRef={textRef} />

      {!posts ? (
        <div className="animate-pulse space-y-4 p-5" role="status" aria-label="Loading posts">
          <div className="h-10 w-1/2 rounded-full bg-soft" />
          <div className="h-48 rounded-2xl bg-soft" />
        </div>
      ) : posts.length ? (
        <>
          {posts.map((post) => (
            <PostCard key={post.id} post={post} myUid={me.id} />
          ))}
          {hasOlder ? (
            <div className="p-5 text-center">
              <button type="button" className="quiet-button" onClick={() => loadOlderPosts().catch(() => setError('Older posts didn’t load. Try again.'))}>
                Load older posts
              </button>
              {error && (
                <p role="alert" className="mt-3 text-sm font-medium text-danger">
                  {error}
                </p>
              )}
            </div>
          ) : (
            <p className="p-6 text-center text-sm text-muted">You’re all caught up</p>
          )}
        </>
      ) : (
        <FirstPost onStory={() => setAdding(true)} onWrite={() => textRef.current?.focus()} />
      )}

      {adding && <StoryComposer onClose={() => setAdding(false)} />}
      {watching && <StoryViewer {...watching} myUid={me.id} onClose={() => setWatching(null)} />}
    </div>
  );
};

export default memo(Timeline);
