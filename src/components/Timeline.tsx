import React, { memo, useRef, useState } from 'react';
import { Eye, Image as ImageIcon, Plus, X } from 'lucide-react';
import { useNow } from '../hooks/useNow';
import type { User } from '../services/account';
import { loadOlderPosts, photoData, photoOf, publish, readPhoto, timeline } from '../services/timeline';
import { STORY_STYLES, storyTextSize } from '../stories';
import type { Post } from '../types';
import { formatListTime } from '../utils';
import Avatar from './Avatar';
import PhotoInput from './PhotoInput';
import PostCard from './PostCard';
import Sticker from './Sticker';
import StoryComposer from './StoryComposer';
import StoryViewer from './StoryViewer';

const CARD = 'relative h-44 w-[7.25rem] shrink-0 snap-start overflow-hidden rounded-2xl text-left transition duration-200 ease-out-expo active:scale-95';

/** A look at someone's newest story. */
const StoryCard: React.FC<{ stories: Post[]; mine: boolean; onOpen: () => void }> = ({ stories, mine, onOpen }) => {
  const now = useNow();
  const story = stories.find((s) => !s.seen) ?? stories[stories.length - 1];
  const fresh = !mine && stories.some((s) => !s.seen);
  const { author } = story;
  const views = Math.max(...stories.map((s) => s.views));
  return (
    <button type="button" onClick={onOpen} className={`${CARD} text-white shadow-card`} style={{ background: STORY_STYLES[story.style || 'night'].background }}>
      {story.photo ? (
        <img src={photoOf(story)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span className="absolute inset-x-2.5 bottom-12 top-12 flex items-center justify-center overflow-hidden text-center font-bold leading-tight [overflow-wrap:anywhere]" style={{ fontSize: storyTextSize(story.text, 0.36) }}>
          <span className="line-clamp-4">{story.text}</span>
        </span>
      )}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent via-40% to-black/75" />
      <span className={`absolute left-2 top-2 rounded-full border-[2.5px] p-0.5 ${fresh ? 'border-[#3fd0ff] bg-black/30' : 'border-white/50'}`}>
        <Avatar name={author.displayName} photoURL={author.photoURL} className="block h-8 w-8 text-xs" />
      </span>
      <span className="absolute inset-x-2.5 bottom-2">
        <span className="block truncate text-sm font-semibold leading-tight">{mine ? 'Your story' : author.displayName}</span>
        <span className="flex items-center gap-1 text-xs">
          {mine && views > 0 ? (
            <>
              <Eye size={13} /> {views}
            </>
          ) : (
            formatListTime(story.at, now)
          )}
        </span>
      </span>
    </button>
  );
};

const PostForm: React.FC<{ me: User }> = ({ me }) => {
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const textRef = useRef<HTMLTextAreaElement>(null);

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
        <div className="flex items-baseline justify-between px-4">
          <h2 className="text-lg font-semibold">Stories</h2>
          <p className="text-sm text-muted">Gone in 24 hours</p>
        </div>
        <div className="no-scrollbar flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-5 pt-3">
          <button type="button" onClick={() => setAdding(true)} className={`${CARD} brand-sky flex flex-col justify-end p-3 shadow-card`}>
            <Sticker id="hi" bare className="absolute left-1/2 top-1 h-24 w-24 -translate-x-1/2" />
            <span className="mb-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0b63c9]">
              <Plus size={22} strokeWidth={2.75} />
            </span>
            <span className="font-semibold leading-tight">Add to your story</span>
          </button>
          {mine && <StoryCard stories={mine} mine onOpen={() => setWatching({ people: [mine], start: 0 })} />}
          {friends.map((list, i) => (
            <StoryCard key={list[0].author.id} stories={list} mine={false} onOpen={() => setWatching({ people: friends, start: i })} />
          ))}
          {!friends.length && posts && (
            <p className="flex w-44 shrink-0 items-center px-3 text-sm text-muted">When friends share a story, it shows up here for a day.</p>
          )}
        </div>
      </section>

      <PostForm me={me} />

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
        <div className="flex flex-col items-center gap-2 px-8 py-8 text-center">
          <Sticker id="chill" play className="h-36 w-36" />
          <h2 className="font-semibold">Nothing here yet</h2>
          <p className="text-muted">Post a photo or a thought. Friends you’ve chatted with will see it.</p>
        </div>
      )}

      {adding && <StoryComposer onClose={() => setAdding(false)} />}
      {watching && <StoryViewer {...watching} myUid={me.id} onClose={() => setWatching(null)} />}
    </div>
  );
};

export default memo(Timeline);
