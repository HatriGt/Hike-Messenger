import { isOffered, labelOf, stickersFor, type StickerId } from './stickers';

/** What people say, and the stickers that answer it, the best one first. Every sticker is in here once. */
const TALK: [said: StickerId[], answers: StickerId[]][] = [
  // Coming and going
  [['morningsun', 'morningcup'], ['morningcup', 'allday-coffeefirst', 'niceday', 'lazyegg']],
  [['goodday', 'niceday', 'goodtime'], ['pupthanks', 'goodtime', 'yesyou', 'hellohello-seeyou']],
  [['goodevening'], ['goodevening', 'talk-teatime', 'howsyou', 'allday-movienight']],
  [['hiballoon', 'puphi', 'hellohello-heythere'], ['hellohello-heythere', 'puphi', 'hellohello-whatsup', 'howsyou']],
  [['howsyou', 'hellohello-whatsup'], ['puphappy', 'talk-chill', 'babe-headache', 'quick-busy']],
  [['hellohello-longtime'], ['pupmiss', 'pupsorry', 'quick-callme', 'talk-teatime']],
  [['hellohello-welcome'], ['pupthanks', 'soexcited', 'puphappy', 'hiballoon']],
  [['pup-guesswho'], ['soexcited', 'hellohello-longtime', 'hellohello-heythere', 'hawww']],
  [['hellohello-seeyou', 'hellohello-byebye', 'talk-thatsit'], ['hellohello-byebye', 'hellohello-seeyou', 'pup-dontgo', 'pupmiss']],
  [['pup-dontgo'], ['lovenotes-hugme', 'hellohello-seeyou', 'pupsorry', 'pup-awww']],
  [['wakey', 'wakeupnow'], ['lazyegg', 'allday-coffeefirst', 'pupangry', 'morningsun']],
  [['lazyegg', 'pup-monday', 'babe-headache'], ['allday-coffeefirst', 'wakeupnow', 'babe-youcan', 'talk-chill']],
  // Night
  [['allday-goodnight', 'sleeptime', 'offtobed'], ['allday-sweetdreams', 'allday-goodnight', 'offtobed', 'pup-dontgo']],
  [['nightsweetie'], ['nightsweetie', 'allday-sweetdreams', 'lovenotes-xoxo', 'pup-dontgo']],
  [['allday-sweetdreams'], ['allday-goodnight', 'offtobed', 'pup-awww', 'pupthanks']],
  // Short answers
  [['pupyes', 'quick-ok', 'quick-done', 'talk-sotrue'], ['talk-awesome', 'soexcited', 'pupthanks', 'talk-bravo']],
  [['quick-nope', 'whateverr', 'dudewhatever'], ['pupcry', 'pupangry', 'whateverr', 'quick-ok']],
  [['quick-lol', 'babe-hahaha', 'dude-hahaha'], ['babe-hahaha', 'dude-hahaha', 'talk-stopit', 'talk-crazy']],
  [['quick-omg', 'hawww', 'babe-saywhat', 'filmy-plottwist', 'talk-ohman', 'kollywood-aiyaiyo', 'tollywood-ayyorama', 'dudehaww', 'dude-seriously', 'dude-ohno'], ['dude-seriously', 'talk-dontworry', 'quick-lol', 'talk-sotrue']],
  [['quick-wow', 'talk-awesome', 'talk-bravo', 'filmy-micdrop'], ['pupthanks', 'lovenotes-blushing', 'puphappy', 'filmy-micdrop']],
  [['quick-onmyway'], ['quick-hurry', 'quick-ok', 'soexcited', 'hellohello-seeyou']],
  [['quick-hurry', 'puplate', 'dontforget'], ['quick-onmyway', 'quick-sorry', 'quick-ok', 'talk-chill']],
  [['quick-busy', 'allday-studytime', 'dude-workmode', 'dudecode'], ['quick-ok', 'babe-youcan', 'quick-goodluck', 'quick-callme']],
  [['quick-callme'], ['quick-ok', 'quick-busy', 'pupyes', 'quick-nope']],
  [['quick-idea'], ['talk-awesome', 'quick-wow', 'talk-sotrue', 'talk-crazy']],
  [['pupthanks', 'quick-thankyou'], ['yesyou', 'pup-awww', 'lovenotes-hugme', 'puphappy']],
  [['quick-goodluck', 'babe-youcan', 'dude-gotthis'], ['pupthanks', 'dude-gotthis', 'soexcited', 'lovenotes-hugme']],
  [['quick-congrats'], ['pupthanks', 'talk-partytime', 'puphappy', 'lovenotes-blushing']],
  // Moods
  [['puphappy', 'soexcited', 'pup-awww', 'dudelaugh'], ['soexcited', 'puphappy', 'talk-partytime', 'pup-awww']],
  [['pupsorry', 'quick-sorry', 'babe-oops'], ['talk-dontworry', 'lovenotes-hugme', 'whateverr', 'babe-introuble']],
  [['talk-dontworry', 'talk-chill'], ['pupthanks', 'quick-ok', 'talk-chill', 'lovenotes-hugme']],
  [['pupcry', 'lovenotes-heartbroken'], ['lovenotes-hugme', 'talk-dontworry', 'pup-awww', 'quick-callme']],
  [['pupangry', 'babe-introuble', 'talk-stopit', 'pup-excuse', 'dudecrap'], ['pupsorry', 'babe-oops', 'talk-chill', 'lovenotes-hugme']],
  [['pupsick'], ['pup-getwell', 'lovenotes-hugme', 'quick-callme', 'pup-awww']],
  [['pup-getwell'], ['pupthanks', 'lovenotes-hugme', 'pup-awww', 'pupsick']],
  [['talk-crazy', 'talk-liar', 'loser', 'dudeloser'], ['dudeloser', 'pup-excuse', 'whateverr', 'pupangry']],
  [['talk-broke'], ['quick-lol', 'talk-ohman', 'lovenotes-hugme', 'talk-sotrue']],
  [['strong', 'babe-bosslady', 'yesyou', 'dudeyes', 'dudestrong', 'dude-toocool', 'dude-yourturn'], ['dudestrong', 'talk-sotrue', 'talk-awesome', 'sweetnames-myqueen']],
  // Food and plans
  [['talk-teatime', 'allday-coffeefirst'], ['pupyes', 'quick-onmyway', 'morningcup', 'quick-busy']],
  [['pupcook', 'pup-dinner', 'allday-lunch'], ['yummm', 'talk-hungry', 'quick-onmyway', 'quick-thankyou']],
  [['talk-hungry', 'yummm'], ['allday-lunch', 'pupcook', 'talk-hungry', 'yummm']],
  [['pup-letsplay', 'talk-partytime', 'allday-weekend', 'allday-movienight'], ['soexcited', 'pupyes', 'quick-onmyway', 'quick-busy']],
  [['dude-letsgo', 'dudetrek'], ['dude-letsgo', 'quick-onmyway', 'soexcited', 'quick-busy']],
  // Love
  [['puplove', 'lovenotes-loveyou', 'lovenotes-onlyyou', 'lovenotes-fromheart', 'lovenotes-forever'], ['lovenotes-loveyou', 'puplove', 'lovenotes-forever', 'lovenotes-blushing']],
  [['pupmiss', 'missyoucat', 'lovenotes-missyou', 'lovenotes-thinking'], ['lovenotes-missyou', 'missyoucat', 'quick-callme', 'lovenotes-hugme']],
  [['lovenotes-marryme', 'lovenotes-bemine'], ['pupyes', 'lovenotes-forever', 'quick-omg', 'quick-nope']],
  [['lovenotes-hugme', 'lovenotes-xoxo', 'bunnies'], ['lovenotes-xoxo', 'pup-awww', 'puplove', 'lovenotes-blushing']],
  [['lovenotes-blushing'], ['sweetnames-cutiepie', 'pup-awww', 'yesyou', 'lovenotes-xoxo']],
  [
    ['honeybunny', 'myprecious', 'sweetums', 'luckycharm', 'sweetnames-mylove', 'sweetnames-sunshine', 'sweetnames-cutiepie', 'sweetnames-babydoll', 'sweetnames-sugar'],
    ['lovenotes-blushing', 'pup-awww', 'sweetnames-mylove', 'lovenotes-xoxo'],
  ],
  [['romeo', 'sweetnames-myking'], ['sweetnames-myqueen', 'lovenotes-blushing', 'pup-awww', 'lovenotes-loveyou']],
  [['sweetnames-myqueen'], ['sweetnames-myking', 'lovenotes-blushing', 'pup-awww', 'lovenotes-loveyou']],
  [['sweetnames-superstar', 'sweetnames-champ'], ['pupthanks', 'lovenotes-blushing', 'strong', 'puphappy']],
  [['hotmama', 'naughty-toohot', 'naughty-comecloser', 'naughty-kissme', 'womanontop', 'lips', 'tease'], ['lovenotes-blushing', 'naughty-behave', 'lovenotes-xoxo', 'quick-omg']],
  [['naughty-behave'], ['babe-oops', 'babe-hahaha', 'quick-ok', 'whateverr']],
  // Kollywood
  [['kollywood-vanakkam'], ['kollywood-vanakkam', 'kollywood-saptiya', 'howsyou', 'puphi']],
  [['kollywood-semma', 'kollywood-mass', 'kollywood-veralevel', 'kollywood-superda'], ['kollywood-nandri', 'kollywood-mass', 'kollywood-veralevel', 'lovenotes-blushing']],
  [['kollywood-saptiya'], ['pupyes', 'talk-hungry', 'yummm', 'quick-nope']],
  [['kollywood-kaapi'], ['pupyes', 'quick-onmyway', 'kollywood-superda', 'quick-busy']],
  [['kollywood-chellam'], ['lovenotes-blushing', 'kollywood-chellam', 'pup-awww', 'puplove']],
  [['kollywood-podadei', 'kollywood-ennada'], ['kollywood-podadei', 'kollywood-ennada', 'babe-hahaha', 'pupsorry']],
  [['kollywood-nandri'], ['yesyou', 'pup-awww', 'kollywood-superda', 'puphappy']],
  [['kwthanivazhi', 'kwthaladhaa', 'kwsingam', 'kwithuthaanmass', 'mcthalastyle', 'mcyourock'], ['kwithuthaanmass', 'kwmachasuper', 'mcthanks', 'kwthaladhaa']],
  [['kwnaanready', 'mcletsgo'], ['mcletsgo', 'kwnaanready', 'mcontheway', 'quick-busy']],
  [['kwmachasuper', 'kwepdiirukku', 'kwalliswell'], ['kwmachasuper', 'mcthanks', 'kollywood-veralevel', 'kwalliswell']],
  [['kwnallavanaa', 'kwnooruthadava'], ['kwaamada', 'kwithuthaanmass', 'mchmm', 'kwsemacomedy']],
  [['kwadengappa', 'kwwhat', 'mchmm'], ['kwaamada', 'kwsemacomedy', 'mchmm', 'mcrelax']],
  [['kwsemacomedy', 'mchaha'], ['mchaha', 'kwsemacomedy', 'mcstoppaa', 'kollywood-podadei']],
  [['kwaamada', 'mcseridaa'], ['kwmachasuper', 'mcthanks', 'mcletsgo', 'mcseridaa']],
  [['mcthanks'], ['mcyourock', 'mcseridaa', 'kollywood-superda', 'lovenotes-hugme']],
  [['mcstoppaa'], ['pupsorry', 'mcrelax', 'mchaha', 'mcsigh']],
  [['mcrelax', 'mcsigh'], ['mcrelax', 'kwalliswell', 'mcseridaa', 'lovenotes-hugme']],
  [['mcontheway', 'mcchecking'], ['mcseridaa', 'quick-hurry', 'kwnaanready', 'mcyourock']],
  [['mcgoodnight'], ['mcgoodnight', 'allday-sweetdreams', 'offtobed', 'pup-dontgo']],
  // Tollywood
  [['tollywood-namaskaram'], ['tollywood-namaskaram', 'tollywood-tinnava', 'howsyou', 'puphi']],
  [['tollywood-keka', 'tollywood-adirindi'], ['pupthanks', 'tollywood-keka', 'tollywood-adirindi', 'lovenotes-blushing']],
  [['tollywood-bangaram', 'tollywood-loveyoura'], ['tollywood-loveyoura', 'tollywood-bangaram', 'lovenotes-blushing', 'puplove']],
  [['tollywood-tinnava'], ['pupyes', 'talk-hungry', 'yummm', 'quick-nope']],
  [['tollywood-nijama'], ['pupyes', 'talk-sotrue', 'babe-hahaha', 'quick-nope']],
  [['tollywood-parledu'], ['pupthanks', 'quick-ok', 'lovenotes-hugme', 'puphappy']],
  // Mollywood
  [['malayalam-adipoli', 'malayalam-kidu'], ['pupthanks', 'malayalam-kidu', 'malayalam-adipoli', 'lovenotes-blushing']],
  [['malayalam-chaya'], ['pupyes', 'malayalam-pokaam', 'quick-onmyway', 'quick-busy']],
  [['malayalam-sughamano'], ['puphappy', 'talk-chill', 'babe-headache', 'malayalam-sughamano']],
  [['malayalam-enteponne'], ['quick-omg', 'babe-hahaha', 'talk-dontworry', 'malayalam-enteponne']],
  [['malayalam-pokaam'], ['pupyes', 'quick-onmyway', 'malayalam-adipoli', 'quick-nope']],
  // Sandalwood
  [['kannada-namaskara'], ['kannada-namaskara', 'kannada-oota', 'howsyou', 'puphi']],
  [['kannada-sakkath', 'kannada-bombat', 'kannada-guruve'], ['kannada-sakkath', 'kannada-bombat', 'kannada-guruve', 'pupthanks']],
  [['kannada-oota'], ['pupyes', 'talk-hungry', 'yummm', 'quick-nope']],
  [['kannada-adjust'], ['quick-ok', 'babe-hahaha', 'quick-nope', 'talk-ohman']],
  // Filmy and Match Day
  [['filmy-waitforit'], ['quick-hurry', 'quick-omg', 'soexcited', 'filmy-plottwist']],
  [['filmy-action', 'filmy-heroentry', 'filmy-blockbuster'], ['quick-wow', 'filmy-blockbuster', 'kollywood-mass', 'talk-bravo']],
  [['filmy-dramaqueen'], ['pup-excuse', 'whateverr', 'sweetnames-myqueen', 'babe-hahaha']],
  [['filmy-theend'], ['hellohello-byebye', 'talk-bravo', 'pupcry', 'filmy-blockbuster']],
  [['match-howzat', 'match-sixer', 'match-whatshot', 'match-comeon'], ['match-whatshot', 'match-sixer', 'match-comeon', 'soexcited']],
  [['match-wewon'], ['match-wewon', 'talk-partytime', 'soexcited', 'talk-bravo']],
  [['match-matchtonight'], ['pupyes', 'match-comeon', 'quick-onmyway', 'quick-busy']],
  // Festivals
  [['festivals-newyear'], ['festivals-newyear', 'talk-partytime', 'pupthanks', 'lovenotes-hugme']],
  [['festivals-christmas'], ['festivals-christmas', 'pupthanks', 'talk-partytime', 'lovenotes-hugme']],
  [['festivals-birthday'], ['pupthanks', 'talk-partytime', 'puphappy', 'lovenotes-hugme']],
  [['festivals-diwali'], ['festivals-diwali', 'pupthanks', 'talk-partytime', 'yummm']],
  [['festivals-holi'], ['festivals-holi', 'pupthanks', 'pup-letsplay', 'soexcited']],
  [['festivals-eid'], ['festivals-eid', 'pupthanks', 'lovenotes-hugme', 'yummm']],
  [['festivals-pongal'], ['festivals-pongal', 'kollywood-nandri', 'pupthanks', 'yummm']],
  [['festivals-onam'], ['festivals-onam', 'pupthanks', 'puphappy', 'yummm']],
  [['festivals-ugadi'], ['festivals-ugadi', 'pupthanks', 'puphappy', 'yummm']],
  [['festivals-rakhi'], ['festivals-rakhi', 'pupthanks', 'lovenotes-hugme', 'pup-awww']],
];
const ANSWERS = new Map(TALK.flatMap(([said, answers]) => said.map((id) => [id, answers] as const)));

/** Stickers to send back to this one. Older stickers are answered like the one that says the same today. */
export function answersTo(id: string): StickerId[] {
  if (isOffered(id)) return ANSWERS.get(id) ?? [];
  const [same] = stickersFor(`${labelOf(id)} `, 1);
  return (same && ANSWERS.get(same)) || [];
}
