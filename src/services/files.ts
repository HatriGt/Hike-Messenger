import { isApp } from '../phone/is';
import { dropUpload, readUpload, saveUpload } from '../phone/saved';
import type { Reply, SentFile } from '../types';
import type { Recording } from '../voice';
import { api, ApiError, isOffline, mediaUrl } from './api';
import { queueMessage } from './live';
import { photoData } from './timeline';
import { createStore } from './store';

const MB = 1024 * 1024;
const MAX_FILE = 100 * MB;
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];

/** Something picked from this device, ready to be sent. */
export interface Picked extends SentFile {
  kind: 'photo' | 'video' | 'file' | 'gif' | 'voice';
  type: string;
  data: Blob;
  /** Addresses that only work on this page. The preview is empty for documents. */
  src: string;
  preview: string;
}

/** Keeps showing the copy on this device after it is sent, so the picture doesn't blink. */
const here = new Map<string, Picked>();
export const fileSrc = (id: string) => here.get(id)?.src ?? mediaUrl(`/api/files/${id}`);
export const filePreview = (id: string) => here.get(id)?.preview || mediaUrl(`/api/files/${id}/preview`);

/** How much of each file has gone out, from 0 to 1. Files that aren't on their way are missing. */
export const uploads = createStore<Record<string, number | undefined>>({});

window.addEventListener('beforeunload', (e) => {
  if (Object.values(uploads.get()).some((part) => part !== undefined)) e.preventDefault();
});

function draw(source: CanvasImageSource, width: number, height: number, most: number) {
  const scale = Math.min(1, most / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}
const previewOf = (source: CanvasImageSource, width: number, height: number) => draw(source, width, height, 640).toDataURL('image/jpeg', 0.7);

const event = (target: HTMLVideoElement, name: string) =>
  new Promise<void>((done, failed) => {
    const timer = setTimeout(failed, 8000);
    target.addEventListener(name, () => (clearTimeout(timer), done()), { once: true });
    target.addEventListener('error', () => (clearTimeout(timer), failed()), { once: true });
  });

/** A phone's gallery can fail to hand over a photo the first time it is asked. */
async function decode(file: File) {
  try {
    return await createImageBitmap(file);
  } catch {
    await new Promise((done) => setTimeout(done, 400));
    return createImageBitmap(new Blob([await file.arrayBuffer()], { type: file.type }));
  }
}

/** Drawing a photo again also drops hidden details, such as where it was taken. */
async function readImage(file: File) {
  const bitmap = await decode(file);
  const { width, height } = bitmap;
  const canvas = draw(bitmap, width, height, 1920);
  const preview = previewOf(bitmap, width, height);
  bitmap.close();
  const data = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
  if (!data) throw new Error('No photo');
  return { data, preview, width: canvas.width, height: canvas.height };
}

async function readVideo(src: string) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const loaded = event(video, 'loadeddata');
  video.src = src;
  await loaded;
  const { videoWidth: width, videoHeight: height, duration } = video;
  if (!width) throw new Error('Only sound');
  // The very first moment is often black.
  const moved = event(video, 'seeked');
  video.currentTime = Math.min(0.5, duration / 2 || 0);
  await moved;
  const preview = previewOf(video, width, height);
  video.removeAttribute('src');
  video.load();
  return { preview, width, height, seconds: Number.isFinite(duration) ? Math.round(duration) : 0 };
}

export const tooBig = (file: File) => file.size > MAX_FILE && !(file.type.startsWith('image/') && file.type !== 'image/gif');

/** Gets a file ready. Photos and videos this browser can't show go as documents. */
export async function pick(file: File, asDocument = false): Promise<Picked> {
  const src = URL.createObjectURL(file);
  const base = { id: crypto.randomUUID() as string, name: file.name || 'File', size: file.size, width: null, height: null, seconds: null, type: file.type, data: file as Blob, src, preview: '' };
  if (!asDocument) {
    try {
      if (file.type === 'image/gif' && file.size <= 5 * MB) return { ...base, kind: 'gif', preview: src };
      if (file.type.startsWith('image/')) {
        const photo = await readImage(file);
        URL.revokeObjectURL(src);
        return { ...base, ...photo, kind: 'photo', size: photo.data.size, type: 'image/jpeg', src: URL.createObjectURL(photo.data) };
      }
      if (VIDEO_TYPES.includes(file.type)) return { ...base, ...(await readVideo(src)), kind: 'video' };
    } catch {
      // Sent as it is, below.
    }
  }
  return { ...base, kind: 'file' };
}

const stops = new Map<string, () => void>();
export const cancelUpload = (id: string) => stops.get(id)?.();
export const isCancelled = (error: unknown) => error instanceof ApiError && error.code === 'cancelled';

async function sendPieces(file: Picked, stopped: () => boolean) {
  const { id, kind, name, type, size, width, height, seconds, data, preview } = file;
  const step = size > 8 * MB ? MB : MB / 4;
  const about = { id, kind, name: name.slice(-255), type, size, ...(preview && { width, height, preview: photoData(preview) }), ...(seconds !== null && { seconds }) };
  let received = -1;
  while (received < size && !stopped()) {
    try {
      const answer: { received: number } =
        received < 0
          ? await api('POST', '/files', about, 60_000)
          : await api('PUT', `/files/${id}?at=${received}`, data.slice(received, received + step), 90_000);
      received = answer.received;
      if (!stopped()) uploads.set({ [id]: received / size });
    } catch (error) {
      if (!isOffline(error)) throw error;
      await new Promise((again) => setTimeout(again, 3000));
    }
  }
}

/** One file at a time, in the order they were picked. Words sent meanwhile don't wait for them. */
let line: Promise<unknown> = Promise.resolve();
function upload(file: Picked) {
  let over = false;
  uploads.set({ [file.id]: 0 });
  const cancelled = new Promise<never>((_, failed) => stops.set(file.id, () => failed(new ApiError('cancelled'))));
  const sent = line.then(() => (over ? undefined : sendPieces(file, () => over)));
  line = Promise.race([sent, cancelled]).catch(() => undefined);
  return Promise.race([sent, cancelled]).finally(() => {
    over = true;
    if (isApp) dropUpload(file.id).catch(() => undefined);
    stops.delete(file.id);
    uploads.set({ [file.id]: undefined });
  });
}

export function sendFile(contactId: string, file: Picked, caption: string, reply?: Reply | null) {
  const { id, name, size, width, height, seconds } = file;
  here.set(id, file);
  // If the app is closed before it is sent, it goes out the next time.
  if (isApp) saveUpload(file).catch((error) => console.warn('This file is lost if Hike closes now:', error));
  return queueMessage(contactId, file.kind, caption, reply, { file: { id, name, size, width, height, seconds }, upload: () => upload(file) });
}

/** Picks up a file that was on its way when the app was closed. Null when it had already arrived. */
export async function resumeUpload(id: string) {
  const saved = await readUpload(id).catch(() => undefined);
  if (!saved) return null;
  // The old address only worked on the old page.
  const file = { ...saved, src: URL.createObjectURL(saved.data) };
  here.set(id, file);
  return () => upload(file);
}

export function sendVoice(contactId: string, { data, seconds, wave }: Recording, reply?: Reply | null) {
  const file: Picked = { id: crypto.randomUUID(), kind: 'voice', name: 'Voice message', size: data.size, width: null, height: null, seconds, type: data.type, data, src: URL.createObjectURL(data), preview: '' };
  return sendFile(contactId, file, wave, reply);
}

export function fileError(error: unknown, name: string) {
  const code = error instanceof ApiError ? error.code : '';
  if (code === 'file-too-big') return `“${name}” is over 100 MB.`;
  if (code === 'files-full') return 'You’ve used all your space for files.';
  if (code === 'too-many-requests') return 'That’s a lot of files. Try again in a while.';
  return `“${name}” wasn’t sent. Try again.`;
}

export const formatSize = (size: number) =>
  size < 1024 ? `${size} B` : size < MB ? `${Math.round(size / 1024)} KB` : `${(size / MB).toFixed(size < 10 * MB ? 1 : 0)} MB`;
export const formatLength = (seconds: number) => `${Math.floor(seconds / 60)}:${`${seconds % 60}`.padStart(2, '0')}`;
/** "PDF" for "Tickets.pdf". */
export const endingOf = (name: string) => /\.([a-z0-9]{1,5})$/i.exec(name)?.[1].toUpperCase() ?? 'FILE';
