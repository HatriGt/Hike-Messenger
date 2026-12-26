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
  { id: 'purr', label: 'Purrfect' },
  { id: 'meow', label: 'Pretty please' },
  { id: 'nap', label: '5 more min' },
  { id: 'judge', label: 'Seriously?' },
  { id: 'hiss', label: 'Don’t even' },
  { id: 'feed', label: 'Feed me' },
  { id: 'samosa', label: 'Garam garam' },
  { id: 'auto', label: 'Aa raha hoon' },
  { id: 'cooker', label: 'Seeti baji!' },
  { id: 'laddoo', label: 'Badhai ho!' },
  { id: 'mirchi', label: 'Too spicy' },
  { id: 'mango', label: 'Aam zindagi' },
  { id: 'six', label: 'Chhakka!' },
  { id: 'howzat', label: 'Howzat?!' },
  { id: 'batting', label: 'Match today?' },
  { id: 'out', label: 'Out!' },
  { id: 'champion', label: 'Champion!' },
  { id: 'toss', label: 'Heads or tails?' },
  { id: 'newyear', label: 'Happy New Year' },
  { id: 'diya', label: 'Happy Diwali' },
  { id: 'holi', label: 'Happy Holi' },
  { id: 'eid', label: 'Eid Mubarak' },
  { id: 'xmas', label: 'Merry Christmas' },
  { id: 'kite', label: 'Kai po che!' },
] as const;

export type StickerId = (typeof STICKERS)[number]['id'];

export interface Pack {
  id: string;
  name: string;
  about: string;
  /** The sticker on the cover. */
  cover: StickerId;
  /** The colours behind the cover. White words go on top, so they need to be dark enough. */
  sky: [string, string];
  /** Everyone starts with these. */
  starter?: boolean;
  isNew?: boolean;
  stickers: StickerId[];
}

export const PACKS: Pack[] = [
  { id: 'utsav', name: 'Utsav', about: 'A wish for every festival', cover: 'newyear', sky: ['#7a1fa2', '#c2255c'], starter: true, isNew: true, stickers: ['newyear', 'xmas', 'kite', 'holi', 'eid', 'diya'] },
  { id: 'billi', name: 'Billi', about: 'The cat runs this chat', cover: 'purr', sky: ['#b0470c', '#cf6a12'], starter: true, isNew: true, stickers: ['purr', 'meow', 'nap', 'judge', 'hiss', 'feed'] },
  { id: 'tadka', name: 'Desi Tadka', about: 'Served extra hot', cover: 'samosa', sky: ['#0b6e4f', '#3c8c2e'], isNew: true, stickers: ['samosa', 'auto', 'cooker', 'laddoo', 'mirchi', 'mango'] },
  { id: 'cricket', name: 'Cricket Fever', about: 'For every match day', cover: 'champion', sky: ['#12489c', '#0b7fab'], isNew: true, stickers: ['howzat', 'six', 'champion', 'out', 'toss', 'batting'] },
  { id: 'everyday', name: 'Everyday', about: 'Hi, thanks and chai', cover: 'hi', sky: ['#0b63c9', '#0a86c4'], starter: true, stickers: ['hi', 'thanks', 'done', 'chai', 'sorry', 'night'] },
  { id: 'moods', name: 'Big Moods', about: 'When words fall short', cover: 'lol', sky: ['#5b3cc4', '#8b3fd1'], starter: true, stickers: ['lol', 'cool', 'party', 'omg', 'angry', 'cry'] },
  { id: 'love', name: 'Love Life', about: 'For the one you text first', cover: 'love', sky: ['#c2185b', '#d8446a'], stickers: ['love', 'kiss', 'hug', 'miss', 'rose', 'broken'] },
  { id: 'campus', name: 'Campus Gang', about: 'Back benchers only', cover: 'bunk', sky: ['#a8480a', '#b3312f'], stickers: ['study', 'bunk', 'late', 'hungry', 'notes', 'chill'] },
];

const LABELS = new Map<string, string>(STICKERS.map(({ id, label }) => [id, label]));

/** Stickers from a newer version of the app may not be known here yet. */
export const isSticker = (id: string): id is StickerId => LABELS.has(id);

export const labelOf = (id: string) => LABELS.get(id) ?? 'Sticker';
