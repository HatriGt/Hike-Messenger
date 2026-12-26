/** Every sticker has a picture with the same name in assets/stickers. */
export const STICKERS = [
  { id: 'morningsun', label: 'Good morning' },
  { id: 'morningcup', label: 'Good morning' },
  { id: 'goodday', label: 'Good day' },
  { id: 'hiballoon', label: 'Hi' },
  { id: 'howsyou', label: 'How’s you?' },
  { id: 'aurbata', label: 'Aur bata' },
  { id: 'wakey', label: 'Wakey wakey' },
  { id: 'wakeupnow', label: 'Wake up!' },
  { id: 'lazyegg', label: 'Feeling lazy' },
  { id: 'pupyes', label: 'Yes' },
  { id: 'pupthanks', label: 'Thank you' },
  { id: 'puphi', label: 'Hello!' },
  { id: 'puphappy', label: 'So happy' },
  { id: 'puplove', label: 'Love you' },
  { id: 'pupmiss', label: 'Miss you' },
  { id: 'pupsorry', label: 'I’m sorry' },
  { id: 'pupcry', label: 'Waaaah' },
  { id: 'pupangry', label: 'Grrrr' },
  { id: 'pupsick', label: 'Not well' },
  { id: 'puplate', label: '3 hours!' },
  { id: 'pupcook', label: 'Cooking' },
  { id: 'honeybunny', label: 'Honey bunny' },
  { id: 'myprecious', label: 'My precious' },
  { id: 'romeo', label: 'Romeo' },
  { id: 'sweetums', label: 'Sweetums' },
  { id: 'luckycharm', label: 'Lucky charm' },
  { id: 'hotmama', label: 'Hot mama!' },
  { id: 'yesyou', label: 'Yes, you' },
  { id: 'soexcited', label: 'Woohoo!' },
  { id: 'whateverr', label: 'Whatever' },
  { id: 'hawww', label: 'Hawww!' },
  { id: 'loser', label: 'Loser' },
  { id: 'strong', label: 'Girl power' },
  { id: 'niceday', label: 'Have a nice day' },
  { id: 'goodtime', label: 'Have a good time' },
  { id: 'goodevening', label: 'Good evening' },
  { id: 'missyoucat', label: 'Miss you' },
  { id: 'babyuth', label: 'Baby uth gaya?' },
  { id: 'sleeptime', label: 'Sleep time' },
  { id: 'nightsweetie', label: 'Good night, sweetie' },
  { id: 'offtobed', label: 'Off to bed' },
  { id: 'yummm', label: 'Yummm' },
  { id: 'bunnies', label: 'Snuggle bunnies' },
  { id: 'womanontop', label: 'Woman on top' },
  { id: 'lips', label: 'Lick' },
  { id: 'dontforget', label: 'Don’t forget' },
  { id: 'tease', label: 'Tease' },
] as const;

/** No longer offered. They stay here for the chats they were sent in. */
const OLD_STICKERS = [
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
  { id: 'dogyes', label: 'Yes!' },
  { id: 'dogthanks', label: 'Thank you' },
  { id: 'dogsorry', label: 'I’m sorry' },
  { id: 'dogmiss', label: 'Miss you' },
  { id: 'dogsleepy', label: 'So sleepy' },
  { id: 'doghungry', label: 'Khana?' },
  { id: 'morning', label: 'Good morning' },
  { id: 'wakeup', label: 'Uth ja!' },
  { id: 'howru', label: 'Kaise ho?' },
  { id: 'whatever', label: 'Whatever' },
  { id: 'gossip', label: 'Phir kya hua?' },
  { id: 'letsgo', label: 'Let’s go!' },
  { id: 'jaan', label: 'Meri jaan' },
  { id: 'bunny', label: 'Honey bunny' },
  { id: 'hero', label: 'My hero' },
  { id: 'cutie', label: 'Cutie pie' },
  { id: 'queen', label: 'Drama queen' },
  { id: 'shona', label: 'Mera shona' },
  { id: 'meenuhi', label: 'Hey!' },
  { id: 'meenuyes', label: 'Haan ji!' },
  { id: 'meenuno', label: 'Nahi!' },
  { id: 'meenunamaste', label: 'Namaste' },
  { id: 'meenuhaww', label: 'Hai Rabba!' },
  { id: 'meenulol', label: 'Hahaha' },
  { id: 'meenucry', label: 'Kyuuun?' },
  { id: 'meenuangry', label: 'Gussa!' },
  { id: 'meenulove', label: 'Love you' },
  { id: 'meenukiss', label: 'Mwaah!' },
  { id: 'meenuslay', label: 'Ekdum hit' },
  { id: 'meenuchai', label: 'Chai?' },
  { id: 'meenunight', label: 'Good night' },
  { id: 'meenucall', label: 'Call me!' },
  { id: 'meenushh', label: 'Chup!' },
  { id: 'meenuplease', label: 'Pleeease' },
  { id: 'buntyhi', label: 'Oye!' },
  { id: 'buntybro', label: 'Bhaaai!' },
  { id: 'buntydone', label: 'Ho gaya!' },
  { id: 'buntyno', label: 'Bilkul nahi' },
  { id: 'buntywhat', label: 'Matlab?' },
  { id: 'buntylol', label: 'Mar gaya' },
  { id: 'buntycry', label: 'Kat gaya' },
  { id: 'buntymoney', label: 'Paise nahi' },
  { id: 'buntycool', label: 'Apna time' },
  { id: 'buntyparty', label: 'Party!' },
  { id: 'buntysleep', label: 'Neend…' },
  { id: 'buntyrespect', label: 'Salute!' },
  { id: 'doghi', label: 'Hello!' },
  { id: 'dogmorning', label: 'Morning!' },
  { id: 'doglove', label: 'Love you' },
  { id: 'dogangry', label: 'Grrrr!' },
  { id: 'dogcry', label: 'Waaaah' },
  { id: 'dogparty', label: 'Woohoo!' },
  { id: 'dogbye', label: 'Bye!' },
  { id: 'dogwhat', label: 'Kya hua?' },
  { id: 'dogjob', label: 'Shabash!' },
  { id: 'dogcool', label: 'No tension' },
  { id: 'lovecrush', label: 'Crush alert!' },
  { id: 'loverain', label: 'Just us two' },
  { id: 'lovepropose', label: 'Marry me?' },
  { id: 'loveride', label: 'Long drive?' },
  { id: 'lovemovie', label: 'Movie date?' },
  { id: 'lovecall', label: 'Miss you' },
  { id: 'lovesong', label: 'Our song' },
  { id: 'lovesorry', label: 'Sorry, baby' },
  { id: 'lovenight', label: 'Good night, love' },
  { id: 'lovehug', label: 'Hug me tight' },
  { id: 'lovejealous', label: 'Who is she?!' },
  { id: 'lovewedding', label: 'Forever us' },
  { id: 'loveflowers', label: 'For my girl' },
  { id: 'himhey', label: 'Hey, beautiful' },
  { id: 'himmorning', label: 'Morning, love' },
  { id: 'himqueen', label: 'My queen' },
  { id: 'himsmile', label: 'Smile for me' },
  { id: 'himyours', label: 'All yours' },
  { id: 'himthink', label: 'Thinking of you' },
  { id: 'himhome', label: 'Reached home?' },
  { id: 'himkiss', label: 'One kiss?' },
  { id: 'himrose', label: 'Only you' },
  { id: 'himhere', label: 'Come here, you' },
  { id: 'herhey', label: 'Hey, handsome' },
  { id: 'herblush', label: 'You’re so cute' },
  { id: 'hermine', label: 'You’re mine' },
  { id: 'herkiss', label: 'Muaaah!' },
  { id: 'hereat', label: 'Did you eat?' },
  { id: 'herwhere', label: 'Where are you?' },
  { id: 'hercall', label: 'Call me, na' },
  { id: 'herdream', label: 'Dream of me' },
  { id: 'herhold', label: 'Hold me' },
  { id: 'herheart', label: 'Take my heart' },
  { id: 'tamilhi', label: 'Vanakkam' },
  { id: 'tamilmass', label: 'Mass!' },
  { id: 'tamilsemma', label: 'Semma!' },
  { id: 'tamilnext', label: 'Vera level!' },
  { id: 'tamilcoffee', label: 'Kaapi?' },
  { id: 'tamileat', label: 'Saptiya?' },
  { id: 'tamilaiyo', label: 'Aiyaiyo!' },
  { id: 'tamildear', label: 'Chellam' },
  { id: 'tamilshoo', label: 'Poda dei!' },
  { id: 'tamillove', label: 'Kaadhal' },
  { id: 'tamilfight', label: 'Kovama?' },
  { id: 'tamilthanks', label: 'Nandri!' },
  { id: 'teluguhi', label: 'Namaskaram' },
  { id: 'telugukeka', label: 'Keka!' },
  { id: 'telugusuper', label: 'Adirindi!' },
  { id: 'telugugold', label: 'Bangaram' },
  { id: 'telugueat', label: 'Biryani time!' },
  { id: 'teluguoops', label: 'Ayyo Rama!' },
  { id: 'telugucool', label: 'Em parledu' },
  { id: 'teluguwhat', label: 'Nijama?!' },
  { id: 'telugurose', label: 'Nee kosam' },
  { id: 'telugulove', label: 'Love you ra' },
  { id: 'bollyarms', label: 'Full filmy' },
  { id: 'bollydil', label: 'Dil se' },
  { id: 'bollytrain', label: 'Pakad haath!' },
  { id: 'bollydance', label: 'Nacho!' },
  { id: 'bollydrama', label: 'Itna drama' },
  { id: 'bollywedding', label: 'Shaadi kab?' },
  { id: 'bollystory', label: 'Picture baaki hai' },
  { id: 'bollyhero', label: 'Asli heroine' },
  { id: 'hollyaction', label: 'Action!' },
  { id: 'hollytwist', label: 'Plot twist!' },
  { id: 'hollystop', label: 'Oh, stop it!' },
  { id: 'hollywinner', label: 'You win!' },
  { id: 'hollymic', label: 'Mic drop' },
  { id: 'hollyboss', label: 'Like a boss' },
  { id: 'hollydate', label: 'Be my date?' },
  { id: 'hollyhero', label: 'To the rescue!' },
  { id: 'hollyend', label: 'Happily ever after' },
  { id: 'malluhi', label: 'Sughamano?' },
  { id: 'malluwow', label: 'Adipoli!' },
  { id: 'malluchaya', label: 'Chaya?' },
  { id: 'malluomg', label: 'Ente ponne!' },
  { id: 'mallulove', label: 'Sneham' },
  { id: 'mallugo', label: 'Pokaam?' },
  { id: 'mallueat', label: 'Onam sadya!' },
  { id: 'mallucool', label: 'Kidu!' },
  { id: 'kannadahi', label: 'Namaskara' },
  { id: 'kannadawow', label: 'Sakkath!' },
  { id: 'kannadaeat', label: 'Oota aaytha?' },
  { id: 'kannadabro', label: 'Guruve!' },
  { id: 'kannadaoops', label: 'Ayyo!' },
  { id: 'kannadalove', label: 'Preethi' },
  { id: 'kannadaadjust', label: 'Swalpa adjust' },
  { id: 'kannadabest', label: 'Bombat!' },
] as const;

type NewStickerId = (typeof STICKERS)[number]['id'];
export type StickerId = NewStickerId | (typeof OLD_STICKERS)[number]['id'];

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
  { id: 'hellohello', name: 'Hello Hello', about: 'Hellos and good mornings', cover: 'morningsun', sky: ['#0b63c9', '#0a86c4'], starter: true, isNew: true, stickers: ['morningsun', 'morningcup', 'goodday', 'hiballoon', 'howsyou', 'aurbata', 'wakey', 'wakeupnow', 'lazyegg'] },
  { id: 'pup', name: 'Bruno', about: 'A very good boy', cover: 'pupyes', sky: ['#a8480a', '#c96a12'], starter: true, isNew: true, stickers: ['pupyes', 'pupthanks', 'puphi', 'puphappy', 'puplove', 'pupmiss', 'pupsorry', 'pupcry', 'pupangry', 'pupsick', 'puplate', 'pupcook'] },
  { id: 'sweetnames', name: 'Pet Names', about: 'What you really call them', cover: 'honeybunny', sky: ['#c2185b', '#d8446a'], starter: true, isNew: true, stickers: ['honeybunny', 'myprecious', 'romeo', 'sweetums', 'luckycharm', 'hotmama'] },
  { id: 'babe', name: 'Babe', about: 'Has a look for everything', cover: 'strong', sky: ['#5b3cc4', '#8b3fd1'], starter: true, isNew: true, stickers: ['yesyou', 'soexcited', 'whateverr', 'hawww', 'loser', 'strong'] },
  { id: 'allday', name: 'All Day Long', about: 'From nice day to good night', cover: 'missyoucat', sky: ['#0b6b52', '#2b8f3e'], starter: true, isNew: true, stickers: ['niceday', 'goodtime', 'goodevening', 'missyoucat', 'babyuth', 'sleeptime', 'nightsweetie', 'offtobed'] },
  { id: 'naughty', name: 'Naughty', about: 'Only for the two of you', cover: 'yummm', sky: ['#a31545', '#d8433c'], isNew: true, stickers: ['yummm', 'bunnies', 'womanontop', 'lips', 'dontforget', 'tease'] },
];

/**
 * What people type when they mean a sticker, in English and Hinglish, the closest first. Matching ignores
 * case and punctuation. The Naughty ones are left out on purpose: they should never pop up while typing.
 */
const WORDS: Partial<Record<NewStickerId, string>> = {
  morningsun: 'good morning, gm, morning, suprabhat, subah, ☀, 🌞',
  morningcup: 'good morning, gm, coffee, chai, tea, ☕',
  goodday: 'good day, gday, 🌼',
  hiballoon: 'hi, hii, hello, hey, yo, hola, namaste, 👋',
  howsyou: 'hows you, how are you, how r u, hru, whats up, wassup, sup, kaise ho, kaisi ho',
  aurbata: 'aur bata, aur batao, aur, batao, tell me, gossip, kya chal raha',
  wakey: 'wakey wakey, wake up, uth ja, utho, alarm, ⏰',
  wakeupnow: 'wake up, uth, uth ja, still sleeping, get up',
  lazyegg: 'feeling lazy, lazy, aalas, bored, tired, 🍳',
  pupyes: 'yes, yess, haan, haanji, ok, okay, sure, yep, done, 👍, ✅',
  pupthanks: 'thank you, thanks, thank u, thx, ty, tysm, shukriya, dhanyawad, nandri, 🙏',
  puphi: 'hello, hi, hey, 🐶, 🐕, 😛',
  puphappy: 'happy, so happy, aww, so sweet, blushing, 😊, ☺',
  puplove: 'love you, i love you, luv u, love u, ily, love, pyaar, ❤, 😍, 🥰',
  pupmiss: 'miss you, miss u, missing you, yaad, yaad aa rahi, 🥺',
  pupsorry: 'sorry, im sorry, sry, my bad, maaf, maaf kar do, 🥺',
  pupcry: 'cry, crying, sad, waah, rona, 😭, 😢',
  pupangry: 'angry, grr, grrr, gussa, annoying, 😡, 😠, 😬',
  pupsick: 'sick, not well, fever, bukhar, bimar, unwell, 🤒, 🤧, 🤕',
  puplate: 'late, so late, 3 hours, kitna late, waiting, where are you, kahan ho, ⏰',
  pupcook: 'cooking, khana, food, dinner, lunch, hungry, bhook, 🍳, 👨‍🍳',
  honeybunny: 'honey bunny, honey, bunny, baby, babe, 🐰',
  myprecious: 'my precious, precious, jaan, meri jaan, 💎',
  romeo: 'romeo, hero, handsome, 😉',
  sweetums: 'sweetums, sweetheart, sweetu, sweet, darling, shona, cutie',
  luckycharm: 'lucky charm, lucky, good luck, all the best, best of luck, 🍀',
  hotmama: 'hot mama, hot, hottie, gorgeous, 🔥, 🥵',
  yesyou: 'yes you, haan tum, tum hi, 🫵',
  soexcited: 'woohoo, haha, lol, yay, yayy, so excited, excited, omg yes, lets go, party, 😂, 🤣, 🥳, 🎉',
  whateverr: 'whatever, jo bhi, idc, i dont care, fine, 🙄',
  hawww: 'haww, omg, what, no way, oh my god, kya, really, 😱, 😮, 😲',
  loser: 'loser, haar gaya, 😜',
  strong: 'strong, you can do it, girl power, i can do it, we can do it, gym, 💪',
  niceday: 'have a nice day, nice day, have a good day, 🌸',
  goodtime: 'have a good time, have fun, enjoy, good time, 🤩',
  goodevening: 'good evening, evening, shubh sandhya, 🌆',
  missyoucat: 'miss you, miss u, missing you, 🐱',
  babyuth: 'baby uth gaya, uth gaya, uth gayi, are you up, awake, 📱',
  sleeptime: 'sleep time, sleepy, sleep, neend, so ja, 😴, 🥱',
  nightsweetie: 'good night sweetie, good night, gn, sweet dreams, shubh ratri, 🌙',
  offtobed: 'off to bed, going to sleep, good night, gn, bed, 🛌, 💤',
};

/** The words and emoji in a text, one by one: "Hiii!! 😂😂" is hi and 😂. */
const wordsIn = (text: string) =>
  (
    text
      .toLowerCase()
      .replace(/['’]|\uFE0F/g, '')
      .match(/[\p{L}\p{M}\p{N}]+|\p{Extended_Pictographic}/gu) ?? []
  ).map((word) => word.replace(/^(?:a*(?:ha){2,}h*|(?:he){2,}h*)$/, 'haha').replace(/(\p{L})\1{2,}/gu, '$1'));

const PHRASES = STICKERS.flatMap(({ id }) => (WORDS[id]?.split(', ') ?? []).map((phrase, rank) => ({ id, rank, words: wordsIn(phrase) })));

/**
 * Stickers that say what was just typed, the best one first. Looks at the last few words only, so they
 * don't stay around for the rest of a long message. A word doesn't have to be finished.
 */
export function stickersFor(text: string, most = 5): StickerId[] {
  const typed = wordsIn(text.slice(-80)).slice(-3);
  const found = new Map<StickerId, number>();
  for (const { id, rank, words } of PHRASES) {
    for (let end = typed.length; end >= words.length; end--) {
      const last = words.length - 1;
      const start = end - words.length;
      const typing = typed[end - 1];
      const whole = typing === words[last];
      // "good ni" is enough for good night, but one short word could still become anything.
      const begun = !whole && end === typed.length && !/\s$/.test(text) && typing.length >= (last ? 2 : 4) && words[last].startsWith(typing);
      if ((!whole && !begun) || words.some((word, i) => i < last && word !== typed[start + i])) continue;
      // Longer phrases say more, and the latest words matter most. Each list starts with
      // the words that fit its sticker best.
      const score = words.length * 4 + end + (whole ? 2 : 0) - rank / 100;
      found.set(id, Math.max(score, found.get(id) ?? 0));
    }
  }
  return [...found].sort(([, a], [, b]) => b - a).slice(0, most).map(([id]) => id);
}

/** Whether a sticker can take the place of this text, because it hardly says anything else. */
export const isShort = (text: string) => wordsIn(text).length <= 3;

const LABELS = new Map<string, string>([...OLD_STICKERS, ...STICKERS].map(({ id, label }) => [id, label]));

/** Stickers from a newer version of the app may not be known here yet. */
export const isSticker = (id: string): id is StickerId => LABELS.has(id);

export const labelOf = (id: string) => LABELS.get(id) ?? 'Sticker';

const OFFERED = new Set<string>(STICKERS.map(({ id }) => id));

/** Whether a sticker can still be sent. */
export const isOffered = (id: string): id is StickerId => OFFERED.has(id);
