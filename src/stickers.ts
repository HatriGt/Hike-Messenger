/** A sticker is sent as text, like a nudge, so it needs no change to the stored data. */
export const STICKERS = [
  { id: 'hi', label: 'Hi!' },
  { id: 'thanks', label: 'Thank you' },
  { id: 'done', label: 'Done!' },
  { id: 'chai', label: 'Chai?' },
  { id: 'sorry', label: 'Sorry' },
  { id: 'night', label: 'Good night' },
  { id: 'lol', label: 'LOL' },
  { id: 'cool', label: 'Cool' },
  { id: 'party', label: 'Woohoo!' },
  { id: 'omg', label: 'OMG' },
  { id: 'angry', label: 'Grrr' },
  { id: 'cry', label: 'So sad' },
  { id: 'love', label: 'Love it' },
  { id: 'kiss', label: 'Muah!' },
  { id: 'hug', label: 'Hug me' },
  { id: 'miss', label: 'Miss you' },
  { id: 'rose', label: 'For you' },
  { id: 'broken', label: 'Why, yaar?' },
  { id: 'study', label: 'Studying' },
  { id: 'bunk', label: 'Bunk?' },
  { id: 'late', label: 'On my way' },
  { id: 'hungry', label: 'So hungry' },
  { id: 'notes', label: 'Notes?' },
  { id: 'chill', label: 'Chill maar' },
] as const;

export type StickerId = (typeof STICKERS)[number]['id'];

export interface Pack {
  id: string;
  name: string;
  about: string;
  /** The sticker on the cover. */
  cover: StickerId;
  /** Everyone starts with these. */
  starter?: boolean;
  isNew?: boolean;
  stickers: StickerId[];
}

export const PACKS: Pack[] = [
  { id: 'love', name: 'Love Life', about: 'For the one you text first', cover: 'love', isNew: true, stickers: ['love', 'kiss', 'hug', 'miss', 'rose', 'broken'] },
  { id: 'campus', name: 'Campus Gang', about: 'Back benchers only', cover: 'bunk', isNew: true, stickers: ['study', 'bunk', 'late', 'hungry', 'notes', 'chill'] },
  { id: 'everyday', name: 'Everyday', about: 'Hi, thanks and chai', cover: 'hi', starter: true, stickers: ['hi', 'thanks', 'done', 'chai', 'sorry', 'night'] },
  { id: 'moods', name: 'Big Moods', about: 'When words fall short', cover: 'lol', starter: true, stickers: ['lol', 'cool', 'party', 'omg', 'angry', 'cry'] },
];

export const labelOf = (id: StickerId) => STICKERS.find((sticker) => sticker.id === id)?.label ?? '';

export const stickerText = (id: StickerId) => `:sticker:${id}:`;

export const stickerIn = (text: string) => {
  const id = /^:sticker:([a-z]+):$/.exec(text)?.[1];
  return STICKERS.find((sticker) => sticker.id === id);
};
