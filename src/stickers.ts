/** A sticker is sent as text, like a nudge, so it needs no change to the stored data. */
export const STICKERS = [
  { id: 'hi', label: 'Hi!' },
  { id: 'lol', label: 'LOL' },
  { id: 'love', label: 'Love it' },
  { id: 'cool', label: 'Cool' },
  { id: 'party', label: 'Woohoo!' },
  { id: 'omg', label: 'OMG' },
  { id: 'thanks', label: 'Thank you' },
  { id: 'done', label: 'Done!' },
  { id: 'chai', label: 'Chai?' },
  { id: 'sorry', label: 'Sorry' },
  { id: 'angry', label: 'Grrr' },
  { id: 'night', label: 'Good night' },
] as const;

export type StickerId = (typeof STICKERS)[number]['id'];

export const stickerText = (id: StickerId) => `:sticker:${id}:`;

export const stickerIn = (text: string) => {
  const id = /^:sticker:([a-z]+):$/.exec(text)?.[1];
  return STICKERS.find((sticker) => sticker.id === id);
};
