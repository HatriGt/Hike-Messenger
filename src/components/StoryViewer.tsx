import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Trash2, X } from 'lucide-react';
import { useNow } from '../hooks/useNow';
import { loadViewers, markStorySeen, photoOf, removePost } from '../services/timeline';
import { STORY_STYLES, storyTextSize } from '../stories';
import type { Post } from '../types';
import { formatListTime } from '../utils';
import Avatar from './Avatar';
import FullScreen, { type Screen } from './FullScreen';

interface StoryViewerProps {
  /** Everyone's stories, one list per person. */
  people: Post[][];
  /** Whose stories to start with. */
  start: number;
  myUid: string;
  onClose: () => void;
}

type Viewers = Awaited<ReturnType<typeof loadViewers>>;

/** Starts at the first story that hasn't been seen. */
const firstNew = (stories: Post[]) => Math.max(0, stories.findIndex((story) => !story.seen));

const Seen: React.FC<{ story: Post; open: boolean; onToggle: () => void }> = ({ story, open, onToggle }) => {
  const now = useNow();
  const [viewers, setViewers] = useState<Viewers | null>(null);
  useEffect(() => {
    let current = true;
    loadViewers(story.id).then((list) => current && setViewers(list), () => undefined);
    return () => {
      current = false;
    };
  }, [story.id]);
  const count = viewers?.length ?? story.views;
  return (
    <div className={`absolute inset-x-0 bottom-0 z-[2] transition-colors ${open ? 'rounded-t-3xl bg-[#171b22]' : ''}`}>
      <button type="button" aria-expanded={open} onClick={onToggle} disabled={!count} className="flex min-h-14 w-full items-center justify-center gap-2 pb-[env(safe-area-inset-bottom)] font-medium">
        <Eye size={20} />
        {count ? `Seen by ${count}` : 'Nobody has seen this yet'}
      </button>
      {open && (
        <ul className="fade-in max-h-72 overflow-y-auto px-4 pb-6">
          {viewers?.map(({ author, at }) => (
            <li key={author.id} className="flex items-center gap-3 py-2">
              <Avatar name={author.displayName} photoURL={author.photoURL} className="h-10 w-10 text-sm" />
              <span className="min-w-0 flex-1 truncate">{author.displayName}</span>
              <span className="text-sm text-white/75">{formatListTime(at, now)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const StoryViewer: React.FC<StoryViewerProps> = ({ people, start, myUid, onClose }) => {
  const now = useNow();
  const [at, setAt] = useState({ person: start, story: firstNew(people[start]) });
  const [loaded, setLoaded] = useState('');
  const [failed, setFailed] = useState('');
  const [held, setHeld] = useState(false);
  const [showSeen, setShowSeen] = useState(false);
  const screen = useRef<Screen>(null);
  const leave = useCallback(() => screen.current?.close(), []);
  const press = useRef({ x: 0, y: 0, at: 0, moved: false });
  const stories = people[at.person];
  const story = stories[at.story];
  const mine = story.author.id === myUid;
  const ready = !story.photo || loaded === story.id;
  const paused = held || showSeen;

  useEffect(() => {
    if (ready && !mine) markStorySeen(story);
  }, [ready, mine, story]);

  const goTo = useCallback(
    (person: number, index?: number) => {
      setFailed('');
      setShowSeen(false);
      if (person >= people.length) leave();
      else if (person >= 0) setAt({ person, story: index ?? firstNew(people[person]) });
    },
    [people, leave]
  );
  const next = () => (at.story + 1 < stories.length ? goTo(at.person, at.story + 1) : goTo(at.person + 1));
  const previous = () => (at.story > 0 ? goTo(at.person, at.story - 1) : goTo(at.person - 1, at.person ? people[at.person - 1].length - 1 : 0));

  /** A long press only pauses, so letting go must not move on. */
  const tap = (move: () => void) => () => {
    const { at: since, moved } = press.current;
    if (!moved && (!since || performance.now() - since < 350)) move();
    press.current.at = 0;
  };
  const release = (e: React.PointerEvent) => {
    setHeld(false);
    const { x, y, at: since } = press.current;
    if (!since || showSeen) return;
    const dx = e.clientX - x;
    const dy = e.clientY - y;
    press.current.moved = Math.hypot(dx, dy) > 24;
    if (dy > 90 && dy > Math.abs(dx)) leave();
    else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) goTo(at.person + (dx < 0 ? 1 : -1));
  };

  const remove = async () => {
    try {
      await removePost(story.id);
      leave();
    } catch {
      setFailed('Your story wasn’t deleted. Try again.');
    }
  };

  return (
    <FullScreen
      ref={screen}
      label={`Story by ${story.author.displayName}`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next();
        if (e.key === 'ArrowLeft') previous();
      }}
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY, at: performance.now(), moved: false };
        setHeld(true);
      }}
      onPointerUp={release}
      onPointerCancel={() => setHeld(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div key={story.id} className="fade-in absolute inset-0 select-none" style={story.photo ? undefined : { background: STORY_STYLES[story.style || 'sky'].background }}>
        {story.photo ? (
          <>
            <img
              src={photoOf(story)}
              alt={story.text || `Photo from ${story.author.displayName}`}
              onLoad={() => setLoaded(story.id)}
              onError={() => setFailed('This story isn’t available any more.')}
              className={`h-full w-full object-contain transition-opacity duration-200 ${ready ? '' : 'opacity-0'}`}
              draggable={false}
            />
            {story.text && (
              <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-6 pb-20 pt-16 text-center text-lg font-medium [overflow-wrap:anywhere]">
                {story.text}
              </p>
            )}
          </>
        ) : (
          <p className="flex h-full items-center justify-center whitespace-pre-wrap px-7 text-center font-bold leading-tight tracking-tight" style={{ fontSize: storyTextSize(story.text) }}>
            <span className="min-w-0 [overflow-wrap:anywhere]">{story.text}</span>
          </p>
        )}
      </div>

      <button type="button" onClick={tap(previous)} aria-label="Previous story" className="group absolute inset-y-0 left-0 flex w-1/3 touch-none items-center p-2 outline-white -outline-offset-4">
        <ChevronLeft size={28} className="opacity-0 transition-opacity [@media(hover:hover)]:group-hover:opacity-90" />
      </button>
      <button type="button" onClick={tap(next)} aria-label="Next story" className="group absolute inset-y-0 right-0 flex w-2/3 touch-none items-center justify-end p-2 outline-white -outline-offset-4">
        <ChevronRight size={28} className="opacity-0 transition-opacity [@media(hover:hover)]:group-hover:opacity-90" />
      </button>

      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent px-3 pb-10 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1">
          {stories.map((other, i) => (
            <span key={other.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
              {(i < at.story || (i === at.story && ready)) && (
                <span
                  onAnimationEnd={next}
                  className={`block h-full bg-white ${i === at.story ? 'story-progress' : ''}`}
                  style={{ animationPlayState: paused ? 'paused' : undefined }}
                />
              )}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Avatar name={story.author.displayName} photoURL={story.author.photoURL} className="h-9 w-9 text-sm" />
          <p className="min-w-0 flex-1 truncate font-semibold">
            {mine ? 'Your story' : story.author.displayName}
            <span className="ml-2 text-sm font-normal text-white">{formatListTime(story.at, now)}</span>
          </p>
          {mine && (
            <button type="button" onClick={remove} aria-label="Delete this story" title="Delete this story" className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15">
              <Trash2 size={20} />
            </button>
          )}
          <button data-first type="button" onClick={leave} aria-label="Close" className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15">
            <X size={24} />
          </button>
        </div>
      </div>
      {mine && <Seen key={`seen-${story.id}`} story={story} open={showSeen} onToggle={() => setShowSeen(!showSeen)} />}
      {failed && (
        <p role="alert" className="pointer-events-none absolute inset-x-6 bottom-20 rounded-xl bg-black/70 p-3 text-center">
          {failed}
        </p>
      )}
    </FullScreen>
  );
};

export default StoryViewer;
