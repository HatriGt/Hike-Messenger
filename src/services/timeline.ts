import type { Activity, Author, Comment, Post, StoryStyle } from '../types';
import { api, mediaUrl } from './api';
import { onTimelineChange } from './live';
import { createStore } from './store';

interface TimelineState {
  posts: Post[] | null;
  stories: Post[];
  hasOlder: boolean;
  /** A friend posted something that hasn't been looked at yet. */
  news: boolean;
  /** Someone liked or commented on one of your posts. */
  activity: boolean;
}
const EMPTY: TimelineState = { posts: null, stories: [], hasOlder: false, news: false, activity: false };
export const timeline = createStore(EMPTY);

type WirePost = Omit<Post, 'at'> & { at: string };
interface Page {
  posts: WirePost[];
  stories: WirePost[];
  hasOlder: boolean;
}
/** Keeps the object of a post that didn't change, so that its card isn't drawn again. */
const toPosts = (fresh: WirePost[], known: Post[] | null) => {
  const before = new Map(known?.map((post) => [post.id, post]));
  return fresh.map((wire): Post => {
    const post = { ...wire, at: new Date(wire.at) };
    const old = before.get(post.id);
    return old && JSON.stringify(old) === JSON.stringify(post) ? old : post;
  });
};

/** Goes up when the account changes, so late answers for the old one are ignored. */
let account = 0;

export async function refreshTimeline() {
  const asked = account;
  const page = await api<Page>('GET', '/timeline');
  if (asked !== account) return;
  const posts = toPosts(page.posts, timeline.get().posts);
  const end = posts[posts.length - 1]?.seq ?? 0;
  // Keep older pages that were already loaded below this one.
  const older = page.hasOlder ? (timeline.get().posts ?? []).filter((post) => post.seq < end) : [];
  timeline.set({
    posts: [...posts, ...older],
    stories: toPosts(page.stories, timeline.get().stories),
    hasOlder: older.length ? timeline.get().hasOlder : page.hasOlder,
  });
}

export async function loadOlderPosts() {
  const asked = account;
  const posts = timeline.get().posts ?? [];
  const page = await api<Page>('GET', `/timeline?before=${posts[posts.length - 1]?.seq ?? 0}`);
  if (asked !== account) return;
  const known = new Set(posts.map((post) => post.id));
  timeline.set({ posts: [...posts, ...toPosts(page.posts, null).filter((p) => !known.has(p.id))], hasOlder: page.hasOlder });
}

/** Keeps the timeline current until the returned function is called. */
export function followTimeline(uid: string) {
  const stop = onTimelineChange(({ by, about }) => {
    if (by !== uid && about === 'post') timeline.set({ news: true });
    if (by !== uid && (about === 'like' || about === 'comment')) timeline.set({ activity: true });
    refreshTimeline().catch(() => undefined);
  });
  return () => {
    stop();
    account++;
    timeline.set(EMPTY);
  };
}

export async function publish(post: { text?: string; photo?: string; story?: boolean; style?: StoryStyle }) {
  await api('POST', '/posts', { id: crypto.randomUUID(), ...post });
  await refreshTimeline().catch(() => undefined);
}

export async function removePost(id: string) {
  await api('DELETE', `/posts/${id}`);
  const { posts, stories } = timeline.get();
  timeline.set({ posts: posts?.filter((p) => p.id !== id) ?? null, stories: stories.filter((p) => p.id !== id) });
}

/** Tells the author that I have seen their story. */
export function markStorySeen(story: Post) {
  if (story.seen) return;
  timeline.set({ stories: timeline.get().stories.map((s) => (s.id === story.id ? { ...s, seen: true } : s)) });
  api('PUT', `/posts/${story.id}/view`).catch(() => undefined);
}

/** Who has seen my story, newest first. */
export const loadViewers = async (id: string) =>
  (await api<{ at: string; author: Author }[]>('GET', `/posts/${id}/views`)).map(({ at, author }) => ({ at: new Date(at), author }));

const change = (id: string, edit: (post: Post) => Post) =>
  timeline.set({ posts: timeline.get().posts?.map((post) => (post.id === id ? edit(post) : post)) ?? null });

export async function setLiked(id: string, liked: boolean) {
  const flip = (to: boolean) =>
    change(id, (post) => (post.liked === to ? post : { ...post, liked: to, likes: post.likes + (to ? 1 : -1) }));
  flip(liked);
  try {
    await api('PUT', `/posts/${id}/like`, { liked });
  } catch (error) {
    flip(!liked);
    throw error;
  }
}

export async function loadComments(postId: string) {
  const comments = await api<(Omit<Comment, 'at'> & { at: string })[]>('GET', `/posts/${postId}/comments`);
  change(postId, (post) => ({ ...post, comments: comments.length }));
  return comments.map((comment): Comment => ({ ...comment, at: new Date(comment.at) }));
}

export const addComment = (postId: string, text: string) =>
  api('POST', `/posts/${postId}/comments`, { id: crypto.randomUUID(), text });

export const removeComment = (id: string) => api('DELETE', `/comments/${id}`);

export const loadActivity = async () =>
  (await api<(Omit<Activity, 'at'> & { at: string })[]>('GET', '/activity')).map(
    (item): Activity => ({ ...item, at: new Date(item.at) })
  );

export const photoOf = (post: Post) => mediaUrl(`/api/posts/${post.id}/photo`);

/** Shrinks a photo to a sensible size, and can cut out its middle square. Drawing it again also drops hidden details such as the location. */
export async function readPhoto(file: File, most = 1440, square = false) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const [width, height] = square ? [side, side] : [bitmap.width, bitmap.height];
  const scale = Math.min(1, most / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, (bitmap.width - width) / 2, (bitmap.height - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

/** The part of a data address that the server wants. */
export const photoData = (address: string) => address.slice(address.indexOf(',') + 1);
