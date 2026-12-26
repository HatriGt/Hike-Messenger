import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react';
import { photoOf, removePost } from '../services/timeline';
import type { Post } from '../types';
import { formatListTime } from '../utils';
import Avatar from './Avatar';

interface StoryViewerProps {
  stories: Post[];
  mine: boolean;
  now: Date;
  onSeen: (story: Post) => void;
  onClose: () => void;
}

const StoryViewer: React.FC<StoryViewerProps> = ({ stories, mine, now, onSeen, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState('');
  const [failed, setFailed] = useState('');
  const [held, setHeld] = useState(false);
  const story = stories[index];
  const ready = loaded === story.id;

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Otherwise "Previous" gets the focus and its outline crosses the photo.
    closeRef.current?.focus();
    return () => dialog?.close();
  }, []);

  const go = useCallback(
    (by: number) => {
      if (index + by >= stories.length) onClose();
      else setIndex(Math.max(0, index + by));
    },
    [index, stories.length, onClose]
  );

  // The clock starts once the photo can be seen, and waits while it is held down.
  useEffect(() => {
    if (!ready || held) return;
    const timer = setTimeout(() => go(1), 5000);
    return () => clearTimeout(timer);
  }, [ready, held, go]);

  const remove = async () => {
    try {
      await removePost(story.id);
      onClose();
    } catch {
      setFailed('Your story wasn’t deleted. Try again.');
    }
  };

  return (
    <dialog
      ref={ref}
      aria-label={`Story by ${story.author.displayName}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onPointerDown={() => setHeld(true)}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      className="dialog h-dvh max-h-none w-screen max-w-none overflow-hidden rounded-none bg-black p-0 text-white backdrop:bg-black/80 sm:h-[min(48rem,92dvh)] sm:w-[27rem] sm:rounded-2xl"
    >
      <img
        key={story.id}
        src={photoOf(story)}
        alt={story.text || `Photo from ${story.author.displayName}`}
        onLoad={() => {
          setLoaded(story.id);
          onSeen(story);
        }}
        onError={() => setFailed('This story isn’t available any more.')}
        className={`absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-200 ${ready ? '' : 'opacity-0'}`}
        draggable={false}
      />
      <button type="button" onClick={() => go(-1)} aria-label="Previous" className="group absolute inset-y-0 -outline-offset-4 outline-white left-0 flex w-1/3 items-center p-2">
        {index > 0 && <ChevronLeft size={28} className="opacity-0 transition-opacity group-hover:opacity-90" />}
      </button>
      <button type="button" onClick={() => go(1)} aria-label="Next" className="group absolute inset-y-0 -outline-offset-4 outline-white right-0 flex w-2/3 items-center justify-end p-2">
        <ChevronRight size={28} className="opacity-0 transition-opacity group-hover:opacity-90" />
      </button>
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-3 pb-10 pt-3">
        <div className="flex gap-1">
          {stories.map((other, i) => (
            <span key={other.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/35">
              {(i < index || (i === index && ready)) && (
                <span className={`block h-full bg-white ${i === index ? 'story-progress' : ''}`} style={{ animationPlayState: held ? 'paused' : undefined }} />
              )}
            </span>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Avatar name={story.author.displayName} photoURL={story.author.photoURL} className="h-9 w-9 text-sm" />
          <p className="min-w-0 flex-1 truncate font-semibold">
            {mine ? 'Your story' : story.author.displayName}
            <span className="ml-2 text-sm font-normal text-white/80">{formatListTime(story.at, now)}</span>
          </p>
          {mine && (
            <button type="button" onClick={remove} aria-label="Delete this story" title="Delete this story" className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15">
              <Trash2 size={20} />
            </button>
          )}
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15">
            <X size={24} />
          </button>
        </div>
      </div>
      {failed && (
        <p role="alert" className="pointer-events-none absolute inset-x-6 bottom-10 rounded-xl bg-black/70 p-3 text-center">
          {failed}
        </p>
      )}
    </dialog>
  );
};

export default StoryViewer;
