import { closeWord, denies, LISTED, scoresFor, wordsIn, type StickerId } from './stickers';

/**
 * What people mean when they don't use the words of a sticker. Each line is one thing to say: the stickers
 * for it, the best one first, and ways to say it. A typed message is compared with all of them by meaning,
 * so "completely worn out" finds "exhausted" without being listed.
 */
const MEANINGS: [StickerId[], string][] = [
  [['babe-headache', 'sleeptime', 'lazyegg'], 'exhausted, i am so exhausted, worn out, wiped out, completely drained, no energy left, so drained, i can barely stand, long day at work, i need a nap, i need some rest, my head hurts'],
  [['sleeptime', 'offtobed', 'allday-goodnight'], 'i am falling asleep, cannot keep my eyes open, i should go to bed now, time to sleep, need to sleep early'],
  [['allday-goodnight', 'allday-sweetdreams', 'nightsweetie'], 'sleep tight, have a peaceful night, rest well tonight, talk tomorrow good night'],
  [['wakeupnow', 'wakey', 'morningsun'], 'are you awake, are you up yet, rise and shine, just woke up, get out of bed'],
  [['mcbore', 'lazyegg'], 'i am bored, nothing to do, so boring, i dont want to do anything today, i dont feel like working'],
  [['talk-hungry', 'pupcook', 'pup-dinner'], 'i am starving, my stomach is growling, i want to eat something, lets order pizza, i could eat a burger, craving something to eat, what is there to eat'],
  [['talk-hungry', 'pupcook'], 'that was delicious, looks tasty, tasty food, mouth watering'],
  [['pup-dinner', 'allday-lunch', 'pupcook'], 'come and eat, i made food for you, breakfast is ready, i am in the kitchen making food'],
  [['allday-coffeefirst', 'talk-teatime', 'kollywood-kaapi'], 'i need caffeine, espresso, lets go to a cafe, want something hot to drink'],
  [['babe-hahaha', 'dude-hahaha', 'quick-lol', 'soexcited'], 'you are hilarious, that is hilarious, i cant stop laughing, dying of laughter, that made me laugh, that cracked me up, good joke, that was so funny'],
  [['pupcry', 'pup-awww', 'lovenotes-hugme'], 'i am sad, feeling down, feeling low, feeling blue, my dog died, my grandmother passed away, i lost my grandfather, i feel like garbage, i am so upset, i feel terrible, i am depressed, i want to cry, having a bad day, worst day ever, i feel lonely, tears'],
  [['lovenotes-heartbroken', 'pupcry'], 'we broke up, my relationship ended, he left me, she left me, she dumped me, you hurt me, my heart hurts'],
  [['pupangry', 'talk-stopit'], 'i am furious, so mad right now, i am pissed off, this makes me angry, so frustrating, this is irritating, that is outrageous, so annoying, i hate this, you are annoying me'],
  [['pupsick', 'pup-getwell'], 'i caught a cold, i feel ill, i have a cough, i have the flu, stomach pain, i am at the hospital, going to the doctor'],
  [['pup-getwell', 'talk-dontworry'], 'hope you feel better, feel better soon, wishing you a speedy recovery, drink water and rest'],
  [['quick-congrats', 'talk-bravo', 'sweetnames-champ'], 'i passed my exam, i passed the test, i cleared my interview, i got my driving license, we got engaged, we are getting married, it is a girl, i got the job, i got promoted, i got selected, i graduated, i did it, we did it, great news, well deserved, what an achievement, i got into college, you are the best'],
  [['talk-bravo', 'talk-awesome', 'quick-congrats'], 'excellent work, impressive work, you did great, you nailed it, so proud, keep it up'],
  [['soexcited', 'puphappy', 'talk-partytime'], 'i cannot wait, i am thrilled, so pumped, looking forward to it, this is the best day ever, hooray'],
  [['puphappy', 'soexcited'], 'i am so glad, feeling great, i am delighted, you made my day, what a lovely surprise, what a wonderful day, that makes me smile'],
  [['talk-awesome', 'quick-wow', 'kwmachasuper', 'kollywood-semma'], 'that is incredible, this is wonderful, magnificent, excellent, impressive, so cool, that looks beautiful, outstanding'],
  [['quick-omg', 'dude-seriously', 'hawww', 'babe-saywhat'], 'i cant believe it, unbelievable, i am shocked, are you serious, are you kidding me, is that true, that is insane'],
  [['babe-saywhat', 'pup-excuse'], 'i dont understand, i dont get it, i am confused, what do you mean, what are you talking about, that makes no sense'],
  [['pupthanks', 'quick-thankyou', 'lovenotes-fromheart'], 'i am grateful, much appreciated, i appreciate it, that is very kind of you, you are so helpful, i owe you one'],
  [['quick-sorry', 'mcsorryda', 'pupsorry'], 'i apologize, my apologies, forgive me, please forgive me, it was my fault, i was wrong, i didnt mean to hurt you, i feel bad about it, dont be mad at me'],
  [['babe-oops', 'dude-ohno', 'talk-ohman'], 'i messed up, i made a mistake, how embarrassing, i screwed up, wrong person, i forgot, i totally forgot'],
  [['talk-dontworry', 'mcrelax', 'kwalliswell', 'talk-chill'], 'everything will be okay, calm down, stay calm, dont be scared, dont stress, it will get better, no need to panic, it is not a big deal'],
  [['babe-youcan', 'dude-gotthis', 'strong', 'quick-goodluck'], 'you are strong, i believe in you, you can win this, never give up, dont give up, stay strong, keep going, you are capable, believe in yourself'],
  [['quick-goodluck', 'luckycharm', 'babe-youcan'], 'i have an interview tomorrow, my exam is tomorrow, wish me luck, i am nervous, i am so nervous about tomorrow, fingers crossed, hope it goes well'],
  [['allday-studytime'], 'i have to finish my assignment, reading my textbook, preparing for the test, revising for exams, homework is due'],
  [['quick-onmyway', 'mcontheway'], 'i will be there soon, almost there, be there in a bit, reaching in five minutes, i will reach soon, on the bus now, i just left home, i am in the car, i am stuck in traffic'],
  [['quick-hurry', 'puplate'], 'you are taking so long, where are you its late, be quick, we are getting late, i have been waiting forever, what is taking so long, faster please'],
  [['quick-busy', 'dude-workmode'], 'i am at work, i am in a meeting right now, cant talk right now, i am in the middle of something, will text you later, talk to you later, i have a lot of work, not now'],
  [['quick-callme'], 'ring me, give me a ring, give me a call, call me when you are free, can we speak, pick up the phone, answer my calls, can we talk on the phone'],
  [['hellohello-seeyou', 'hellohello-byebye'], 'see you tomorrow, see you later, catch you later, meet you soon, until next time, i have to go now, i gotta go, got to run, i am leaving now, goodbye, farewell, take care bye'],
  [['pup-dontgo', 'lovenotes-missyou'], 'please stay, dont leave me, stay with me, stay a little longer'],
  [['lovenotes-missyou', 'pupmiss', 'missyoucat'], 'wish you were here, i wish i could see you, i want to see you, i want to meet you, i cant live without you, when will i see you again, it is not the same without you'],
  [['lovenotes-thinking', 'lovenotes-missyou'], 'you are on my mind, i cant stop thinking about you, i dreamt about you'],
  [['lovenotes-loveyou', 'puplove', 'lovenotes-fromheart'], 'i adore you, you mean everything to me, you mean the world to me, i am falling for you, crazy about you, you are my everything, i am in love with you'],
  [['lovenotes-forever', 'lovenotes-bemine', 'lovenotes-onlyyou'], 'i want to be with you forever, we belong together, my soulmate, my whole life with you, happy anniversary, will you be my girlfriend, will you be my boyfriend'],
  [['lovenotes-hugme', 'pup-awww'], 'i need a hug, i want a cuddle, cuddle with me, hold me, sending you a hug, embrace, come cuddle'],
  [['pup-awww', 'sweetnames-cutiepie', 'lovenotes-blushing'], 'you are adorable, that is adorable, such a lovely baby, what a cute puppy, so sweet of you'],
  [['lovenotes-blushing', 'puphappy'], 'you are making me shy, i am flattered, thats a nice compliment, you are too kind, you smell nice'],
  [['sweetnames-myqueen', 'hotmama', 'sweetnames-cutiepie'], 'you look beautiful, you look stunning, so pretty, you look gorgeous in that dress, you are beautiful'],
  [['talk-partytime', 'soexcited'], 'lets celebrate, lets throw a party, we should go dancing, lets go out tonight, drinks tonight, celebration'],
  [['allday-movienight', 'filmy-action'], 'want to watch a film, lets go to the cinema, what should we watch tonight, lets watch a series'],
  [['allday-weekend', 'talk-partytime'], 'finally the week is over, holidays start tomorrow, no work tomorrow, day off, vacation'],
  [['pup-monday', 'talk-ohman'], 'back to work tomorrow, i dont want to go to the office, i hate going to work, i hate mondays, back to school'],
  [['pup-letsplay', 'match-matchtonight'], 'wanna play a game, lets play football, lets go outside and play, want to play video games'],
  [['match-wewon', 'match-whatshot'], 'our team won the game, we beat them, victory, we are the champions, what a win'],
  [['dude-letsgo', 'dudetrek'], 'lets go on a trip, planning a road trip, going to the mountains, i want to travel, packing my bags, ready for the trip'],
  [['dude-workmode', 'dudecode'], 'fixing bugs, writing code, i am coding all day, programming, on my laptop working'],
  [['dudestrong', 'strong'], 'going to the gym, leg day, just finished my workout, lifting weights'],
  [['talk-broke', 'mckaasuilla'], 'i have no money left, broke till payday, my wallet is empty, i cant afford it, too expensive, i spent all my money, waiting for payday'],
  [['talk-liar'], 'i dont believe you, you lied to me, that is a lie, stop lying to me, you are not telling the truth'],
  [['talk-crazy', 'whateverr'], 'you are insane, have you lost your mind, you are nuts, what is wrong with you, are you stupid'],
  [['whateverr', 'dudewhatever', 'talk-thatsit'], 'i dont really care, who cares, do what you want, not my problem, i dont give a damn'],
  [['talk-thatsit', 'talk-stopit'], 'i give up, i quit, i am done with you, i have had enough, leave me alone, dont talk to me'],
  [['talk-sotrue', 'pupyes'], 'i totally agree, you are right, absolutely, exactly what i was thinking, makes sense, that is a good point, good point, i think so too'],
  [['pupyes', 'quick-ok'], 'sounds good, sounds great, sounds like a plan, that works for me, of course, i would love to, count me in, alright then, fine by me, fine with me, no problem'],
  [['quick-nope'], 'i dont think so, i would rather not, i cant do that, not a chance, absolutely not, i disagree, i dont want to'],
  [['quick-done'], 'i finished it, it is all finished, i completed the work, already did it, task completed'],
  [['mchmm', 'kwwhat'], 'let me think about it, i am not sure, i am thinking, i need to think'],
  [['mcnaanirukken', 'lovenotes-hugme'], 'i am always here for you, you are not alone, you can count on me, i will support you, you can tell me anything'],
  [['mclateaagum'], 'i am running late, i will be a bit late, sorry i got delayed, it will take me longer'],
  [['vvchinnapulla'], 'stop being childish, stop behaving like a child, you are acting like a kid'],
  [['vvrusk'], 'i am not afraid of risk, it is risky but i will do it, i love taking risks'],
  [['mctreateppo'], 'you owe me a treat, when are you treating us, buy us dinner'],
  [['kwnaanready', 'mcletsgo'], 'i am ready, i am all set, ready when you are'],
  [['quick-idea'], 'i just thought of something, i have a suggestion, i know what we should do, i figured it out, i know how to fix it, i have a plan'],
  [['hellohello-longtime', 'lovenotes-missyou'], 'it has been ages, it has been so long, havent seen you in years, havent heard from you, we havent talked in a while, where have you been'],
  [['howsyou', 'hellohello-whatsup'], 'how have you been, how is it going, how was your day, are you doing okay, hope you are well, how is everything, how is life, hows life, what are you doing'],
  [['hellohello-heythere', 'puphi', 'hiballoon'], 'greetings, nice to meet you, anyone there, good to see you'],
  [['niceday', 'goodday', 'goodtime'], 'hope you have a great day, enjoy your day, have a lovely day, have a great time, have a safe trip, enjoy your trip'],
  [['filmy-dramaqueen'], 'stop being so dramatic, you are overreacting, dont be so dramatic'],
  [['filmy-waitforit'], 'i have a surprise for you, just wait and see, something big is coming, guess what'],
  [['match-comeon', 'match-howzat'], 'our team is batting, watching the world cup, he took a wicket'],
  // Everyday messages no sticker answers. When one of these is closer, nothing is suggested.
  [
    [],
    `yesterday, tomorrow, today, tonight, now, later, here, good, i, you, this, him, her, i am, you are, we are, they are, he is, she is, it is, that is, there is, i have, i will, i was, do you, can you, will you, did you, if you, and then, we live near the school,
    the train is at seven, bring the blue bag, send me the file, i sent you an email, the meeting is at ten, meeting moved to friday, what time is it, what is the address, where is the station,
    can you buy milk, pick up the kids, i am at the shop, the car needs petrol, did you pay the bill, transfer the money to my account, the password is wrong, check the website, open the document, call the plumber,
    we need to discuss the project, the report is on the table, i will send it tomorrow, send me your address, she wants a new phone, he took the car, the milk is finished, which bus goes there, i will take the bus, my new phone number, which colour do you want, how much does it cost, the price is five hundred, turn left at the bridge,
    it is raining outside, the weather is cold today, the bus was full, my brother lives in chennai, he works at a bank, she is my cousin, we have two dogs, the door is open, the keys are in the drawer, the lift is broken, my phone is broken, the baby is sleeping, is the water hot, i need the invoice, she is on leave, where did you park, is the shop open,
    how many people are coming, i ordered a new laptop, the parcel arrived, the wifi is not working, update the software, the class starts at nine, page twenty of the book, he said she would come, they went to the market,
    i think it was last week, let me check, give me the link, share your location, did you see the message, tell him to come, what is your name, who is that, when is the flight, book the tickets, the hotel is near the beach,
    put it in the fridge, wash the clothes, the light is on, i need the documents, read the instructions, the bank is closed today, on the second floor, the first one is better, the game starts at eight, about the house,
    do you have a charger, i am reading a book, he is my friend, we are at the airport, the doctor said two weeks, i bought new shoes, can you send me the photos, the music is loud, take the medicine after food`,
  ],
];

/** Closer than this, and two messages say about the same. */
const ALIKE = 0.68;

/** A longer message is about more than one thing. */
const MOST_WORDS = 9;

/** How people spell in chats. */
const SPELLED = new Map(
  'u:you|ur:your|r:are|gud:good|nite:night|nyt:night|bday:birthday|luv:love|plz:please|pls:please|gonna:going|wanna:want|gotta:have|tmrw:tomorrow|tmr:tomorrow|tom:tomorrow|2day:today|2moro:tomorrow|coz:because|cuz:because|abt:about|msg:message|gf:girlfriend|bf:boyfriend|dunno:dont know|apologise:apologize|yum:delicious|yummy:delicious|sooo:so|vry:very|wat:what|wht:what|hv:have|dnt:dont|thnx:thanks|thanx:thanks|mrng:morning|mis:miss|tc:take care|ppl:people|rn:now'
    .split('|')
    .map((pair) => pair.split(':') as [string, string])
);

interface Said {
  group: number;
  denied: boolean;
  vector: Float32Array;
}

/** Finds stickers for words that aren't on any list: misspelled ones, and ones that mean the same. */
export type Finder = (text: string, most?: number) => StickerId[];

/**
 * Reads the table of words made by tools/stickers/meaning.py. Everything happens on this device, so what
 * is typed is never sent anywhere.
 */
export function readMeanings(table: ArrayBuffer): Finder {
  const [length, size] = new Uint32Array(table, 0, 2);
  const rows = new Map(new TextDecoder().decode(new Uint8Array(table, 8, length)).split('\n').map((word, i) => [word, i]));
  const numbers = new Int8Array(table, 8 + length);

  /** What some words mean together, or nothing when there are too few words to tell. */
  const meaningOf = (words: string[]) => {
    const vector = new Float32Array(size);
    let known = 0;
    for (const word of words) {
      const row = rows.get(word);
      if (row === undefined) continue;
      known++;
      for (let i = 0; i < size; i++) vector[i] += numbers[row * size + i];
    }
    const long = Math.hypot(...vector);
    if (!long || known * 3 < words.length * 2) return null;
    return vector.map((n) => n / long);
  };

  const said: Said[] = MEANINGS.flatMap(([, phrases], group) =>
    phrases.split(',').flatMap((phrase) => {
      const words = wordsIn(phrase);
      const vector = meaningOf(words);
      return vector ? [{ group, denied: denies(words), vector }] : [];
    })
  );

  // The words of the lines above can be misspelled as well. Real words are never touched.
  const words = new Set([...LISTED, ...MEANINGS.flatMap(([stickers, phrases]) => (stickers.length ? wordsIn(phrases) : []))]);

  const byMeaning = (words: string[]): { stickers: StickerId[]; alike: number } => {
    const vector = words.length <= MOST_WORDS ? meaningOf(words) : null;
    if (!vector) return { stickers: [], alike: 0 };
    const denied = denies(words);
    const best = new Map<number, number>();
    for (const { group, denied: other, vector: phrase } of said) {
      // "Not hungry" is close to "hungry", and says the opposite.
      if (denied !== other && MEANINGS[group][0].length) continue;
      let alike = 0;
      for (let i = 0; i < size; i++) alike += vector[i] * phrase[i];
      if (alike > (best.get(group) ?? ALIKE)) best.set(group, alike);
    }
    const [first, second] = [...best].sort(([, a], [, b]) => b - a);
    if (!first) return { stickers: [], alike: 0 };
    const more = second && first[1] - second[1] < 0.05 ? MEANINGS[second[0]][0] : [];
    return { stickers: MEANINGS[first[0]][0].length ? [...MEANINGS[first[0]][0], ...more] : [], alike: first[1] };
  };

  return (text, most = 5) => {
    // Only the last sentence counts, the way the last words do for the exact ones.
    const sentence = text.trimEnd().split(/[.!?\n,]+(?=\s*\S)/).pop() ?? '';
    const unfinished = !/[\s.!?,]$/.test(text);
    const typed = wordsIn(sentence);
    const spelled = typed.flatMap((word, i) => {
      const better = SPELLED.get(word);
      if (better) return better.split(' ');
      return rows.has(word) || words.has(word) || (unfinished && i === typed.length - 1 && word.length < 4) ? [word] : [closeWord(word, words) ?? word];
    });
    const exact = scoresFor(text);
    const mended = spelled.join(' ') === typed.join(' ') ? exact : scoresFor(spelled.join(' ') + (unfinished ? '' : ' '));
    const meant = byMeaning(spelled).stickers;
    // "I passed my exam" is about more than the exam, so what it means comes before the word in it.
    const listed = [...exact, ...mended];
    const phrases = listed.filter(([, score]) => score >= 10);
    const first = typed.length > 2 ? phrases : listed;
    const found = [...first.map(([id]) => id), ...(first.length ? [] : meant), ...(typed.length > 2 ? listed.map(([id]) => id) : [])];
    return [...new Set(found)].slice(0, most);
  };
}
