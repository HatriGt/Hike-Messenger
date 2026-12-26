import React, { memo, useCallback, useEffect, useState } from 'react';
import { Heart, MessageCircle, SendHorizontal, Trash2, Users } from 'lucide-react';
import { useNow } from '../hooks/useNow';
import { addComment, loadComments, photoOf, removeComment, removePost, setLiked } from '../services/timeline';
import type { Comment, Post } from '../types';
import { formatListTime } from '../utils';
import Avatar from './Avatar';

const PARTS = /(https?:\/\/[^\s<>"]+[^\s<>".,!?;:)\]}']|#[\p{L}\p{N}_]+)/gu;

const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split(PARTS).map((part, i) =>
      i % 2 === 0 ? (
        part
      ) : part.startsWith('#') ? (
        <span key={i} className="text-link">
          {part}
        </span>
      ) : (
        <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-link underline underline-offset-2">
          {part}
        </a>
      )
    )}
  </>
);

const Comments: React.FC<{ post: Post; myUid: string; now: Date; onError: (message: string) => void }> = ({ post, myUid, now, onError }) => {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => loadComments(post.id).then(setComments), [post.id]);
  // The count changes when someone else comments.
  useEffect(() => {
    load().catch(() => onError('Comments didn’t load. Try again.'));
  }, [load, post.comments, onError]);

  const act = async (work: () => Promise<unknown>, message: string) => {
    setBusy(true);
    onError('');
    try {
      await work();
      await load();
    } catch {
      onError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-4 pt-3">
      <ul className="space-y-3">
        {comments?.map((comment) => (
          <li key={comment.id} className="group flex items-start gap-2.5">
            <Avatar name={comment.author.displayName} photoURL={comment.author.photoURL} className="h-8 w-8 text-xs" />
            <p className="min-w-0 flex-1 text-[0.9375rem] leading-snug [overflow-wrap:anywhere]">
              <span className="font-semibold">{comment.author.displayName}</span> <Rich text={comment.text} />
              <span className="ml-2 whitespace-nowrap text-[0.8125rem] text-muted">{formatListTime(comment.at, now)}</span>
            </p>
            {(comment.author.id === myUid || post.author.id === myUid) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => act(() => removeComment(comment.id), 'The comment wasn’t deleted. Try again.')}
                aria-label={`Delete comment by ${comment.author.displayName}`}
                title="Delete comment"
                className="icon-button -my-1 h-9 w-9 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-70"
              >
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="relative mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          const body = text.trim();
          if (body) act(() => addComment(post.id, body).then(() => setText('')), 'Your comment wasn’t added. Try again.');
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          placeholder="Add a comment"
          aria-label="Add a comment"
          className="field rounded-full border-transparent py-2.5 pr-12"
        />
        <button type="submit" disabled={busy || !text.trim()} aria-label="Send comment" className="icon-button absolute right-0.5 top-0.5 text-link">
          <SendHorizontal size={20} />
        </button>
      </form>
    </div>
  );
};

const ACTION =
  'inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[0.9375rem] font-medium tabular-nums transition duration-200 ease-out-expo hover:bg-soft active:scale-95';

const PostCard: React.FC<{ post: Post; myUid: string }> = ({ post, myUid }) => {
  const now = useNow();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** Only a like that was just given bursts, not the ones that were already there. */
  const [justLiked, setJustLiked] = useState(false);
  const [error, setError] = useState('');

  return (
    <article className="border-b border-line pb-4 pt-5" aria-label={`Post by ${post.author.displayName}`}>
      <header className="flex items-center gap-3 px-4">
        <Avatar name={post.author.displayName} photoURL={post.author.photoURL} className="h-10 w-10 text-sm" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold leading-tight">{post.author.displayName}</h2>
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <time dateTime={post.at.toISOString()}>{formatListTime(post.at, now)}</time>
            <span aria-hidden>·</span>
            <Users size={14} aria-label="Seen by friends" />
          </p>
        </div>
        {post.author.id === myUid &&
          (confirming ? (
            <span className="flex gap-1 text-sm font-medium">
              <button type="button" className="min-h-11 px-2 text-muted" onClick={() => setConfirming(false)}>
                Keep
              </button>
              <button
                type="button"
                className="min-h-11 px-2 text-danger"
                onClick={() => removePost(post.id).catch(() => setError('Your post wasn’t deleted. Try again.'))}
              >
                Delete post
              </button>
            </span>
          ) : (
            <button type="button" className="icon-button" onClick={() => setConfirming(true)} aria-label="Delete post" title="Delete post">
              <Trash2 size={18} />
            </button>
          ))}
      </header>
      {post.text && (
        <p className="whitespace-pre-wrap px-4 pt-2.5 leading-snug [overflow-wrap:anywhere]">
          <Rich text={post.text} />
        </p>
      )}
      {post.photo && (
        <img src={photoOf(post)} alt={`Photo from ${post.author.displayName}`} loading="lazy" className="mx-4 mt-3 max-h-[30rem] min-h-32 w-[calc(100%-2rem)] rounded-2xl bg-soft object-cover" />
      )}
      <div className="flex items-center gap-1 px-2.5 pt-1.5">
        <button
          type="button"
          className={`${ACTION} ${post.liked ? 'text-[#d61f55] dark:text-[#ff6b92]' : 'text-muted'}`}
          aria-pressed={post.liked}
          aria-label={`Like, ${post.likes} so far`}
          onClick={() => {
            setJustLiked(!post.liked);
            setLiked(post.id, !post.liked).catch(() => setError('Your like wasn’t saved. Try again.'));
          }}
        >
          <span className={justLiked && post.liked ? 'like-burst' : undefined}>
            <Heart size={22} className={post.liked ? 'fill-current' : ''} />
          </span>
          {post.likes || 'Like'}
        </button>
        <button type="button" className={`${ACTION} text-muted`} aria-expanded={open} aria-label={`Comments, ${post.comments} so far`} onClick={() => setOpen(!open)}>
          <MessageCircle size={22} />
          {post.comments || 'Comment'}
        </button>
      </div>
      {open && <Comments post={post} myUid={myUid} now={now} onError={setError} />}
      {error && (
        <p role="alert" className="px-4 pt-2 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </article>
  );
};

export default memo(PostCard);
