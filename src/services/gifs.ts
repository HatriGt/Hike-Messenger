import { api } from './api';

/** A GIF message's text is an address and a size, like "https://…/a.webp#320x240". */
export interface Gif {
  src: string;
  width: number;
  height: number;
}
export function readGif(text: string): Gif | null {
  const parts = /^(.+)#(\d+)x(\d+)$/.exec(text);
  return parts && { src: parts[1], width: Number(parts[2]), height: Number(parts[3]) };
}

/** Google's moving emoji. The name is part of the address. */
const NOTO = 'https://fonts.gstatic.com/s/e/notoemoji/latest/';
export const movingEmoji = [
  '1f602', '1f60d', '1f973', '1f62d', '1f618', '1f60e', '1f923', '1f970', '1f929', '1f97a', '1f92f', '1f621',
  '1f631', '1f914', '1f644', '1f634', '2764_fe0f', '1f525', '1f44f', '1f44d', '1f64f', '1f4aa', '1f389', '1f4af',
].map((code) => ({
  emoji: String.fromCodePoint(...code.split('_').map((part) => parseInt(part, 16))),
  text: `${NOTO}${code}/512.webp#512x512`,
}));

export const isMovingEmoji = (text: string) => text.startsWith(NOTO);

const MAX_GIF = 5 * 1024 * 1024;

/** Saves a GIF from this device on our server. Returns the text to send. */
export async function uploadGif(file: File) {
  if (file.type !== 'image/gif') throw new Error('Pick a GIF. Other photos can’t be sent here yet.');
  if (file.size > MAX_GIF) throw new Error('That GIF is over 5 MB. Try a smaller one.');
  const address = await new Promise<string>((done, failed) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = failed;
    reader.readAsDataURL(file);
  });
  const data = address.slice(address.indexOf(',') + 1);
  return (await api<{ text: string }>('POST', '/gifs', { data }, 120_000)).text;
}

let key: Promise<string> | null = null;
/** The key for GIF search, or empty when the server has none. */
export function gifKey() {
  key ??= api<{ key: string }>('GET', '/gif-search').then(
    (answer) => answer.key,
    () => {
      key = null;
      return '';
    }
  );
  return key;
}

interface KlipyFile {
  url: string;
  width: number;
  height: number;
}
type KlipySizes = Partial<Record<'hd' | 'md' | 'sm' | 'xs', Partial<Record<'gif' | 'webp', KlipyFile>>>>;
export interface FoundGif {
  /** Sent in the message. */
  text: string;
  preview: Gif;
  title: string;
}

/** Popular GIFs, or the ones that match some words. Goes straight to KLIPY, as its rules ask. */
export async function findGifs(words: string, signal: AbortSignal): Promise<FoundGif[]> {
  const query = new URLSearchParams({ per_page: '30', content_filter: 'high', format_filter: 'gif,webp', ...(words && { q: words }) });
  const response = await fetch(`https://api.klipy.com/api/v1/${await gifKey()}/gifs/${words ? 'search' : 'trending'}?${query}`, { signal });
  if (!response.ok) throw new Error(`KLIPY answered ${response.status}`);
  const answer: { data?: { data?: { title?: string; file?: KlipySizes }[] } } = await response.json();
  return (answer.data?.data ?? []).flatMap(({ title = '', file }) => {
    const pick = (size?: Partial<Record<'gif' | 'webp', KlipyFile>>) => size?.webp ?? size?.gif;
    const full = pick(file?.md) ?? pick(file?.sm) ?? pick(file?.hd);
    const small = pick(file?.sm) ?? full;
    if (!full || !small) return [];
    return [{ text: `${full.url}#${full.width}x${full.height}`, preview: { src: small.url, width: small.width, height: small.height }, title }];
  });
}
