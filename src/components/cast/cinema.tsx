import type { StickerId } from '../../stickers';
import { Left, Right } from './love';
import { at, BLUE, GREEN, Heart, ORANGE, PINK, RED, type Scene, TEAL, VIOLET } from './parts';
import { arm, Person } from './person';
import { Biryani, Burst, Clapper, Confetti, Cup, FilterCoffee, Garland, Glasses, LeafMeal, Mic, Popcorn, Rose, Scooter, Star, Sweat, Trophy } from './things';

const BLACK: [string, string] = ['#3a4058', '#191c2b'];
const GOLD: [string, string] = ['#ffb91f', '#d98200'];
const CREAM: [string, string] = ['#fff1d6', '#e0b878'];

/** Palms together: arms, and the hands themselves in the right skin. */
const folded = [arm('l', [62, 220], [112, 212], 'grip', 62), arm('r', [178, 220], [128, 212], 'grip', -62)];
const Palms = ({ skin, line }: { skin: string; line: string }) => (
  <g><path d="M120 156q-12 14-12 32v20q0 8 12 8t12-8v-20q0-18-12-32Z" fill={skin} stroke={line} strokeWidth="2.500" strokeLinejoin="round" /><path d="M120 162v46" stroke={line} strokeWidth="2.500" className="inner" /></g>
);

/** A pack for each film world. The faces are our own, and so are the lines. */
export const CINEMA = {
  /* Kollywood: Malar and Kathir */
  tamilhi: {
    drawing: <Person who="malar" cloth={PINK} eyes="shut" mouth="smile" move="st-breathe" front={folded} over={<Palms skin="#f6bd8b" line="#b57044" />} />,
    words: [at('Vanakkam', ['Pacifico', 'red'], 40)],
  },
  tamilmass: {
    drawing: <Person who="kathir" cloth={RED} mouth="smirk" tilt={-7} extra={<Glasses />} front={[arm('r', [214, 190], [186, 124], 'grip', -26, { className: 'st-pop' })]} />,
    words: [at('Mass!', ['Bangers', 'gold'], 66)],
  },
  tamilsemma: {
    drawing: <><Star at={[218, 44]} size={1.8} /><Person who="malar" cloth={TEAL} eyes="wink" brows="up" mouth="grin" tilt={7} front={[arm('l', [34, 196], [42, 140], 'two', -12, { className: 'st-wave' })]} /></>,
    words: [at('Semma!', ['Chewy', 'pink'], 57)],
  },
  tamilnext: {
    drawing: <Person who="kathir" cloth={GOLD} eyes="happy" brows="up" mouth="grin" tilt={4} move="st-bob" front={[arm('r', [212, 160], [198, 92], 'point', 8), arm('l', [28, 196], [44, 146], 'thumb', -8)]} />,
    words: [at('Vera level!', ['Bangers', 'teal'], 46)],
  },
  tamilcoffee: {
    drawing: <Person who="malar" cloth={GREEN} eyes="happy" brows="up" mouth="smile" tilt={-5} front={[arm('r', [212, 214], [190, 184], 'grip', -8)]} over={<FilterCoffee at={[198, 150]} />} />,
    words: [at('Kaapi?', ['Chewy', 'brown'], 55, 245, { x: 104 })],
  },
  tamileat: {
    drawing: <><Person who="kathir" wear="veshti" cloth={GREEN} eyes="open" look={[0, 3]} brows="up" mouth="tongue" tilt={5} /><LeafMeal at={[120, 188]} /></>,
    words: [at('Saptiya?', ['Lilita One', 'green'], 45, 254)],
  },
  tamilaiyo: {
    drawing: <><Burst at={[120, 110]} from={-60} to={60} near={104} far={120} count={5} color="#ff3d6e" /><Person who="kathir" cloth={VIOLET} eyes="wide" brows="up" mouth="yawn" move="st-shake" place="translate(12 22) scale(.9)" front={[arm('l', [38, 190], [68, 100], 'palm', 14), arm('r', [202, 190], [172, 100], 'palm', -14)]} /></>,
    words: [at('Aiyaiyo!', ['Bangers', 'red'], 53)],
  },
  tamildear: {
    drawing: <><Person who="kathir" cloth={BLUE} eyes="shut" brows="up" mouth="kiss" tilt={-7} /><Heart at={[204, 90]} size={1.7} tilt={12} className="st-float" /></>,
    words: [at('Chellam', ['Pacifico', 'pink'], 46)],
  },
  tamilshoo: {
    drawing: <Person who="malar" cloth={VIOLET} eyes="half" brows="doubt" mouth="flat" tilt={-8} move="st-shake" front={[arm('r', [212, 186], [204, 134], 'palm', 34, { className: 'st-wave' })]} />,
    words: [at('Poda dei!', ['Lilita One', 'purple'], 44, 245, { x: 114 })],
  },
  tamillove: {
    drawing: <Person who="kathir" cloth={PINK} eyes="hearts" brows="up" mouth="grin" tilt={6} move="st-bob" />,
    words: [at('Kaadhal', ['Pacifico', 'red'], 46)],
  },
  tamilfight: {
    drawing: <Person who="kathir" cloth={GREEN} eyes="teary" brows="sad" mouth="smile" tilt={-5} front={[arm('r', [216, 214], [204, 182], 'grip', -4)]} over={<Rose at={[208, 126]} tilt={6} />} />,
    words: [at('Kovama?', ['Chewy', 'red'], 50, 245, { x: 112 })],
  },
  tamilthanks: {
    drawing: <><Star at={[214, 60]} size={1.4} /><Person who="kathir" wear="veshti" cloth={GOLD} eyes="happy" mouth="smile" tilt={6} move="st-bob" front={folded} over={<Palms skin="#d6945f" line="#8b512a" />} /></>,
    words: [at('Nandri!', ['Lilita One', 'orange'], 51)],
  },

  /* Tollywood: Sitara and Arjun */
  teluguhi: {
    drawing: <Person who="sitara" wear="saree" plus={['bindi']} cloth={GREEN} eyes="shut" mouth="smile" move="st-breathe" front={folded} over={<Palms skin="#ffd3b3" line="#d69270" />} />,
    words: [at('Namaskaram', ['Pacifico', 'pink'], 35)],
  },
  telugukeka: {
    drawing: <Person who="arjun" cloth={BLACK} eyes="open" brows="angry" mouth="grin" tilt={-5} move="st-jump" front={[arm('l', [26, 186], [44, 126], 'fist', -10), arm('r', [214, 186], [196, 126], 'fist', 10)]} />,
    words: [at('Keka!', ['Bangers', 'gold'], 66)],
  },
  telugusuper: {
    drawing: <Person who="sitara" cloth={BLUE} eyes="happy" brows="up" mouth="grin" tilt={-5} move="st-bob" front={[arm('l', [30, 196], [44, 142], 'thumb', -8), arm('r', [210, 196], [196, 142], 'thumb', 8)]} />,
    words: [at('Adirindi!', ['Chewy', 'orange'], 51)],
  },
  telugugold: {
    drawing: <Person who="arjun" cloth={TEAL} eyes="shut" brows="up" mouth="smile" tilt={-6} move="st-breathe" front={[arm('r', [186, 226], [138, 206], 'palm', -62)]} />,
    words: [at('Bangaram', ['Pacifico', 'orange'], 41, 252)],
  },
  telugueat: {
    drawing: <><Person who="arjun" cloth={RED} eyes="hearts" brows="up" mouth="tongue" tilt={7} /><Biryani at={[62, 192]} size={0.8} /></>,
    words: [at('Biryani time!', ['Lilita One', 'orange'], 36, 253)],
  },
  teluguoops: {
    drawing: <Person who="sitara" cloth={VIOLET} eyes="shut" brows="sad" mouth="o" tilt={-9} move="st-shake" front={[arm('r', [214, 172], [172, 100], 'palm', -46)]} extra={<Sweat at={[62, 60]} />} />,
    words: [at('Ayyo Rama!', ['Bangers', 'purple'], 45)],
  },
  telugucool: {
    drawing: <><Star at={[214, 64]} size={1.6} /><Person who="arjun" cloth={ORANGE} mouth="smirk" tilt={-8} extra={<Glasses />} front={[arm('l', [58, 230], [148, 214], 'palm', 78), arm('r', [182, 230], [96, 212], 'palm', -78)]} /></>,
    words: [at('Em parledu', ['Bangers', 'blue'], 45)],
  },
  teluguwhat: {
    drawing: <><Burst at={[120, 112]} from={-60} to={60} near={104} far={120} count={5} color="#8b4dff" /><Person who="sitara" cloth={PINK} eyes="wide" brows="up" mouth="o" tilt={5} place="translate(12 22) scale(.9)" front={[arm('r', [196, 214], [158, 168], 'palm', -22)]} /></>,
    words: [at('Nijama?!', ['Lilita One', 'pink'], 47)],
  },
  telugurose: {
    drawing: <Person who="arjun" wear="tux" cloth={BLACK} eyes="wink" brows="up" mouth="smirk" tilt={-5} front={[arm('r', [216, 214], [204, 182], 'grip', -4)]} over={<Rose at={[208, 126]} tilt={6} />} />,
    words: [at('Nee kosam', ['Pacifico', 'red'], 40)],
  },
  telugulove: {
    drawing: <Person who="sitara" cloth={RED} eyes="happy" brows="up" mouth="grin" tilt={5} front={[arm('l', [66, 230], [94, 206], 'grip', 40), arm('r', [174, 230], [146, 206], 'grip', -40)]} over={<Heart at={[120, 188]} size={2.6} className="st-pop" />} />,
    words: [at('Love you ra', ['Pacifico', 'pink'], 37, 252)],
  },

  /* Bollywood: Simi and Rohan */
  bollyarms: {
    drawing: <Person who="rohan" cloth={BLACK} eyes="shut" brows="up" mouth="smile" tilt={-9} move="st-breathe" back={[arm('l', [36, 184], [10, 140], 'palm', -36), arm('r', [204, 184], [230, 140], 'palm', 36)]} />,
    words: [at('Full filmy', ['Pacifico', 'red'], 41)],
  },
  bollydil: {
    drawing: <Person who="simi" cloth={RED} eyes="wink" brows="up" mouth="smile" tilt={6} front={[arm('l', [64, 230], [92, 204], 'grip', 40), arm('r', [176, 230], [148, 204], 'grip', -40)]} over={<Heart at={[120, 186]} size={2.7} className="st-pop" />} />,
    words: [at('Dil se', ['Pacifico', 'pink'], 50, 248)],
  },
  bollytrain: {
    drawing: <Person who="rohan" cloth={BLUE} eyes="open" brows="up" mouth="grin" tilt={-8} front={[arm('r', [210, 206], [214, 152], 'palm', 40, { className: 'st-wave' })]} />,
    words: [at('Pakad haath!', ['Bangers', 'orange'], 42)],
  },
  bollydance: {
    drawing: <Person who="simi" cloth={PINK} eyes="happy" brows="up" mouth="grin" tilt={-10} move="st-jump" place="translate(14 30) scale(.88)" back={[arm('l', [30, 158], [44, 88], 'point', 10), arm('r', [214, 176], [226, 116], 'point', 24)]} />,
    words: [at('Nacho!', ['Bangers', 'gold'], 60)],
  },
  bollydrama: {
    drawing: <Person who="simi" cloth={VIOLET} eyes="shut" brows="sad" mouth="wail" tilt={-13} move="st-breathe" front={[arm('r', [216, 168], [166, 92], 'palm', -64)]} />,
    words: [at('Itna drama', ['Chewy', 'purple'], 44)],
  },
  bollywedding: {
    drawing: <Person who="simi" wear="saree" cloth={RED} plus={['tikka', 'bindi']} eyes="open" look={[4, -4]} brows="up" mouth="smile" tilt={-6} over={<Garland />} />,
    words: [at('Shaadi kab?', ['Pacifico', 'red'], 37, 252)],
  },
  bollystory: {
    drawing: <Person who="rohan" cloth={ORANGE} eyes="wink" brows="up" mouth="grin" tilt={6} over={<g className="st-pop"><Clapper at={[46, 176]} tilt={-6} size={0.82} /></g>} />,
    words: [at('Picture baaki hai', ['Bangers', 'gold'], 34, 250)],
  },
  bollyhero: {
    drawing: <><Star at={[216, 46]} size={1.8} /><Person who="simi" wear="jacket" cloth={BLACK} mouth="smirk" tilt={8} extra={<Glasses />} front={[arm('l', [36, 206], [62, 156], 'fist', 14)]} /></>,
    words: [at('Asli heroine', ['Bangers', 'pink'], 42)],
  },

  /* Hollywood: Ruby and Max */
  hollyaction: {
    drawing: <Person who="max" cloth={BLACK} eyes="open" brows="angry" mouth="grin" tilt={-5} over={<g className="st-pop"><Clapper at={[196, 172]} tilt={6} size={0.82} /></g>} />,
    words: [at('Action!', ['Bangers', 'red'], 54, 252)],
  },
  hollytwist: {
    drawing: <><Person who="ruby" cloth={GREEN} eyes="wide" brows="up" mouth="o" move="st-shake" tilt={5} /><Popcorn at={[62, 194]} size={0.9} /></>,
    words: [at('Plot twist!', ['Bangers', 'red'], 47, 250)],
  },
  hollystop: {
    drawing: <><Heart at={[32, 66]} size={1.2} tilt={-12} className="st-float" /><Person who="ruby" cloth={RED} eyes="happy" brows="up" mouth="smile" tilt={-9} move="st-bob" front={[arm('r', [214, 200], [200, 146], 'palm', 22, { className: 'st-wave' })]} /></>,
    words: [at('Oh, stop it!', ['Pacifico', 'red'], 37)],
  },
  hollywinner: {
    drawing: <><Confetti /><Person who="ruby" cloth={GOLD} eyes="teary" brows="up" mouth="grin" place="translate(0 6)" front={[arm('r', [214, 196], [198, 144], 'grip', 4)]} over={<Trophy at={[204, 98]} />} /></>,
    words: [at('You win!', ['Pacifico', 'gold'], 47)],
  },
  hollymic: {
    drawing: <><Person who="max" wear="jacket" cloth={RED} eyes="half" brows="doubt" mouth="smirk" tilt={-7} front={[arm('l', [30, 184], [26, 134], 'palm', -20)]} /><g className="st-drop"><Mic at={[32, 168]} tilt={24} /></g></>,
    words: [at('Mic drop', ['Bangers', 'pink'], 52, 247, { x: 130 })],
  },
  hollyboss: {
    drawing: <Person who="max" cloth={BLACK} mouth="smirk" extra={<Glasses />} front={[arm('l', [58, 230], [148, 214], 'palm', 78), arm('r', [182, 230], [96, 212], 'palm', -78)]} />,
    words: [at('Like a boss', ['Bangers', 'gold'], 45)],
  },
  hollydate: {
    drawing: <Person who="max" cloth={VIOLET} eyes="wink" brows="up" mouth="grin" tilt={-5} front={[arm('r', [216, 214], [204, 182], 'grip', -4)]} over={<Rose at={[208, 126]} tilt={6} />} />,
    words: [at('Be my date?', ['Pacifico', 'pink'], 36)],
  },
  hollyhero: {
    drawing: <><Burst at={[190, 60]} from={0} to={100} near={36} far={50} count={4} /><Person who="ruby" wear="hero" cloth={BLUE} eyes="open" brows="angry" mouth="grin" tilt={-5} move="st-jump" front={[arm('r', [212, 156], [190, 86], 'fist', 6)]} /></>,
    words: [at('To the rescue!', ['Bangers', 'blue'], 39)],
  },
  hollyend: {
    drawing: <><Left who="max" cloth={BLACK} eyes="shut" mouth="smile" tilt={13} place="translate(0 34) scale(.74)" /><Right who="ruby" cloth={PINK} eyes="shut" mouth="smile" tilt={-13} place="translate(66 34) scale(.74)" /></>,
    words: [at('Happily ever after', ['Pacifico', 'red'], 28)],
  },

  /* Mollywood: Ammu and Unni */
  malluhi: {
    drawing: <Person who="ammu" cloth={CREAM} eyes="happy" brows="up" mouth="grin" tilt={-6} front={[arm('r', [214, 190], [212, 136], 'palm', 14, { className: 'st-wave' })]} />,
    words: [at('Sughamano?', ['Chewy', 'green'], 42)],
  },
  malluwow: {
    drawing: <Person who="unni" cloth={RED} eyes="happy" brows="up" mouth="grin" move="st-jump" front={[arm('l', [30, 194], [42, 138], 'thumb', -8), arm('r', [210, 194], [198, 138], 'thumb', 8)]} />,
    words: [at('Adipoli!', ['Bangers', 'red'], 54)],
  },
  malluchaya: {
    drawing: <Person who="unni" wear="shirt" cloth={TEAL} eyes="wink" brows="up" mouth="smile" tilt={-5} front={[arm('r', [212, 212], [188, 182], 'grip', -8)]} over={<Cup at={[198, 152]} />} />,
    words: [at('Chaya?', ['Chewy', 'brown'], 55, 245, { x: 104 })],
  },
  malluomg: {
    drawing: <><Burst at={[120, 110]} from={-60} to={60} near={112} far={126} count={5} color="#ff3d6e" /><Person who="ammu" cloth={VIOLET} eyes="wide" brows="up" mouth="yawn" move="st-pop" place="translate(12 22) scale(.9)" front={[arm('l', [50, 206], [74, 164], 'palm', 12), arm('r', [190, 206], [166, 164], 'palm', -12)]} /></>,
    words: [at('Ente ponne!', ['Bangers', 'purple'], 44)],
  },
  mallulove: {
    drawing: <Person who="unni" cloth={GREEN} eyes="shut" brows="up" mouth="smile" tilt={5} move="st-breathe" front={[arm('l', [66, 230], [94, 206], 'grip', 40), arm('r', [174, 230], [146, 206], 'grip', -40)]} over={<Heart at={[120, 188]} size={2.6} className="st-pop" />} />,
    words: [at('Sneham', ['Pacifico', 'pink'], 47, 254)],
  },
  mallugo: {
    drawing: <g className="st-bob"><Person who="unni" wear="shirt" cloth={ORANGE} mouth="smirk" extra={<Glasses />} place="translate(26 8) scale(.78)" low={250} /><Scooter color="#ff5a4d" dark="#b3261c" /></g>,
    words: [at('Pokaam?', ['Lilita One', 'blue'], 50, 252)],
  },
  mallueat: {
    drawing: <><Person who="ammu" cloth={CREAM} eyes="open" brows="up" mouth="grin" tilt={-4} /><LeafMeal at={[120, 188]} /></>,
    words: [at('Onam sadya!', ['Lilita One', 'orange'], 37, 254)],
  },
  mallucool: {
    drawing: <><Star at={[216, 60]} size={1.6} /><Person who="unni" cloth={BLUE} mouth="smirk" tilt={7} extra={<Glasses />} front={[arm('l', [34, 200], [50, 146], 'two', -12)]} /></>,
    words: [at('Kidu!', ['Bangers', 'teal'], 64)],
  },

  /* Sandalwood: Bhoomi and Kiran */
  kannadahi: {
    drawing: <Person who="bhoomi" wear="saree" plus={['bindi']} cloth={RED} eyes="shut" mouth="smile" move="st-breathe" front={folded} over={<Palms skin="#cd8d61" line="#8f5733" />} />,
    words: [at('Namaskara', ['Pacifico', 'orange'], 38)],
  },
  kannadawow: {
    drawing: <Person who="kiran" cloth={BLUE} eyes="wink" brows="up" mouth="grin" tilt={-6} front={[arm('r', [212, 194], [198, 140], 'thumb', 8, { className: 'st-pop' })]} />,
    words: [at('Sakkath!', ['Bangers', 'gold'], 54)],
  },
  kannadaeat: {
    drawing: <><Person who="bhoomi" wear="kurti" cloth={GREEN} eyes="happy" brows="up" mouth="tongue" tilt={5} /><LeafMeal at={[120, 188]} /></>,
    words: [at('Oota aaytha?', ['Lilita One', 'green'], 36, 254)],
  },
  kannadabro: {
    drawing: <><Burst at={[200, 112]} from={-40} to={60} near={34} far={48} count={4} /><Person who="kiran" cloth={ORANGE} eyes="open" brows="up" mouth="grin" tilt={5} front={[arm('r', [214, 196], [198, 140], 'fist', 14, { className: 'st-pop' })]} /></>,
    words: [at('Guruve!', ['Lilita One', 'orange'], 50)],
  },
  kannadaoops: {
    drawing: <Person who="bhoomi" cloth={VIOLET} eyes="squeeze" brows="sad" mouth="teeth" tilt={-8} move="st-shake" extra={<Sweat at={[62, 62]} />} front={[arm('r', [214, 176], [180, 106], 'palm', -34)]} />,
    words: [at('Ayyo!', ['Bangers', 'purple'], 60)],
  },
  kannadalove: {
    drawing: <Person who="kiran" cloth={RED} eyes="happy" brows="up" mouth="smile" tilt={-6} front={[arm('r', [214, 208], [202, 166], 'palm', 6)]} over={<Heart at={[204, 126]} size={2} tilt={8} className="st-pop" />} />,
    words: [at('Preethi', ['Pacifico', 'pink'], 48)],
  },
  kannadaadjust: {
    drawing: <Person who="kiran" cloth={GREEN} eyes="teary" brows="sad" mouth="smile" tilt={8} front={[arm('l', [62, 222], [108, 204], 'fist', 42), arm('r', [178, 222], [132, 204], 'fist', -42)]} />,
    words: [at('Swalpa adjust', ['Chewy', 'blue'], 38)],
  },
  kannadabest: {
    drawing: <><Confetti /><Person who="bhoomi" cloth={PINK} eyes="happy" brows="up" mouth="grin" move="st-jump" place="translate(12 24) scale(.9)" back={[arm('l', [28, 176], [26, 110], 'palm', -10), arm('r', [212, 176], [214, 110], 'palm', 10)]} /></>,
    words: [at('Bombat!', ['Bangers', 'pink'], 57)],
  },
} satisfies Partial<Record<StickerId, Scene>>;
