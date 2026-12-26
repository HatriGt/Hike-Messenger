import type { StickerId } from '../../stickers';
import { at, BLUE, GREEN, Heart, ORANGE, PINK, RED, type Scene, TEAL, VIOLET } from './parts';
import { arm, Person, type PersonProps } from './person';
import { Bouquet, Crown, Garland, Glasses, Headphones, Moon, Popcorn, RingBox, Rose, Scooter, Zs } from './things';

/*
 * One person, one feeling, and at most one thing to hold. Two people only where it takes two,
 * and no scenery: a sticker has to read at a glance.
 */

/** Two of them, side by side. */
export const Left = (person: PersonProps) => <Person low={284} place="translate(-10 36) scale(.72)" {...person} />;
export const Right = (person: PersonProps) => <Person low={284} place="translate(78 36) scale(.72)" {...person} />;

const CREAM: [string, string] = ['#fff1d6', '#e0b878'];
const NAVY: [string, string] = ['#3b4468', '#1c2140'];
const ROSE: [string, string] = ['#ff7fae', '#dd4a82'];
const YELLOW: [string, string] = ['#ffb01f', '#d17800'];

const onCheeks = [arm('l', [44, 222], [66, 180], 'palm', 22), arm('r', [196, 222], [174, 180], 'palm', -22)];
const onHeart = [arm('r', [186, 226], [138, 206], 'palm', -62)];

export const LOVE = {
  /* Love Story: either of them could say it */
  lovecrush: {
    drawing: <Person who="simi" wear="kurti" cloth={PINK} eyes="hearts" brows="up" mouth="smile" tilt={6} move="st-bob" front={onCheeks} />,
    words: [at('Crush alert!', ['Bangers', 'pink'], 43)],
  },
  loverain: {
    drawing: <Person who="kathir" cloth={TEAL} eyes="wink" brows="up" mouth="smile" tilt={-5} front={[arm('r', [212, 194], [200, 138], 'two', 10, { className: 'st-wave' })]} />,
    words: [at('Just us two', ['Pacifico', 'blue'], 37)],
  },
  lovepropose: {
    drawing: <Person who="max" cloth={NAVY} eyes="open" brows="sad" mouth="grin" tilt={-6} front={[arm('r', [212, 212], [194, 176], 'grip', -4)]} over={<g className="st-pop"><RingBox at={[196, 152]} /></g>} />,
    words: [at('Marry me?', ['Pacifico', 'red'], 41)],
  },
  loveride: {
    drawing: <g className="st-bob"><Person who="arjun" cloth={ORANGE} mouth="smirk" tilt={-5} place="translate(26 8) scale(.78)" low={250} extra={<Glasses />} /><Scooter /></g>,
    words: [at('Long drive?', ['Lilita One', 'orange'], 41, 250)],
  },
  lovemovie: {
    drawing: <><Person who="bhoomi" cloth={YELLOW} eyes="wink" brows="up" mouth="grin" tilt={6} /><Popcorn at={[66, 196]} size={0.9} /></>,
    words: [at('Movie date?', ['Lilita One', 'orange'], 40, 252)],
  },
  lovecall: {
    drawing: <><Heart at={[212, 62]} size={1.5} tilt={12} className="st-float" /><Person who="ammu" wear="kurti" cloth={PINK} eyes="teary" brows="sad" mouth="smile" tilt={-6} move="st-breathe" /></>,
    words: [at('Miss you', ['Pacifico', 'pink'], 45)],
  },
  lovesong: {
    drawing: <Person who="bunty" cloth={RED} eyes="shut" brows="up" mouth="smile" tilt={-8} move="st-bob" extra={<Headphones />} />,
    words: [at('Our song', ['Pacifico', 'purple'], 43)],
  },
  lovesorry: {
    drawing: <Person who="rohan" wear="shirt" cloth={GREEN} eyes="teary" brows="sad" mouth="sad" tilt={5} move="st-breathe" front={[arm('l', [38, 186], [62, 124], 'fist', 20), arm('r', [202, 186], [178, 124], 'fist', -20)]} />,
    words: [at('Sorry, baby', ['Chewy', 'blue'], 42)],
  },
  lovenight: {
    drawing: <><Person who="ruby" wear="hoodie" cloth={ROSE} eyes="shut" mouth="smile" tilt={-7} move="st-breathe" /><Moon at={[210, 50]} /></>,
    words: [at('Good night, love', ['Pacifico', 'purple'], 31)],
  },
  lovehug: {
    drawing: (
      <><Left who="kiran" wear="hoodie" cloth={ORANGE} eyes="happy" mouth="smile" tilt={13} place="translate(-6 16) scale(.76)" low={300} />
        <Right who="meenu" wear="hoodie" cloth={ROSE} eyes="shut" mouth="smile" tilt={-13} place="translate(64 32) scale(.76)" /></>
    ),
    words: [at('Hug me tight', ['Chewy', 'orange'], 40)],
  },
  lovejealous: {
    drawing: <Person who="sitara" cloth={PINK} eyes="roll" brows="angry" mouth="flat" tilt={-6} move="st-shake" front={[arm('l', [60, 230], [146, 212], 'palm', 78), arm('r', [180, 230], [98, 210], 'palm', -78)]} />,
    words: [at('Who is she?!', ['Bangers', 'red'], 43, 250)],
  },
  lovewedding: {
    drawing: (
      <><Left who="kathir" wear="sherwani" cloth={CREAM} eyes="happy" brows="up" mouth="grin" tilt={5} over={<Garland />} />
        <Right who="malar" cloth={RED} plus={['tikka']} eyes="shut" mouth="smile" tilt={-7} over={<Garland />} /></>
    ),
    words: [at('Forever us', ['Pacifico', 'red'], 41)],
  },
  loveflowers: {
    drawing: <Person who="rohan" wear="shirt" cloth={BLUE} eyes="wink" brows="up" mouth="smirk" tilt={6} front={[arm('l', [30, 214], [40, 184], 'grip', 10)]} over={<Bouquet at={[40, 150]} />} />,
    words: [at('For my girl', ['Pacifico', 'pink'], 39)],
  },

  /* From Him */
  himhey: {
    drawing: <Person who="arjun" cloth={TEAL} eyes="wink" brows="up" mouth="smirk" tilt={-6} front={[arm('r', [212, 194], [200, 138], 'palm', 12, { className: 'st-wave' })]} />,
    words: [at('Hey, beautiful', ['Pacifico', 'teal'], 34)],
  },
  himmorning: {
    drawing: <Person who="unni" wear="shirt" cloth={ORANGE} eyes="happy" brows="up" mouth="grin" tilt={5} move="st-bob" />,
    words: [at('Morning, love', ['Pacifico', 'orange'], 35)],
  },
  himqueen: {
    drawing: <Person who="kathir" cloth={VIOLET} eyes="happy" brows="up" mouth="smile" tilt={-6} front={[arm('r', [214, 206], [202, 164], 'palm', 6)]} over={<g className="st-bob"><Crown at={[204, 124]} tilt={8} /></g>} />,
    words: [at('My queen', ['Pacifico', 'purple'], 42)],
  },
  himsmile: {
    drawing: <Person who="kiran" cloth={BLUE} eyes="happy" brows="up" mouth="grin" tilt={4} front={[arm('l', [26, 208], [46, 174], 'point', 36), arm('r', [214, 208], [194, 174], 'point', -36)]} />,
    words: [at('Smile for me', ['Chewy', 'blue'], 40)],
  },
  himyours: {
    drawing: <Person who="rohan" wear="hoodie" cloth={RED} eyes="shut" brows="up" mouth="smile" tilt={-7} move="st-breathe" front={onHeart} />,
    words: [at('All yours', ['Pacifico', 'red'], 44, 252)],
  },
  himthink: {
    drawing: <><Heart at={[204, 48]} size={2} tilt={10} className="st-float" /><Person who="unni" wear="shirt" cloth={GREEN} eyes="open" look={[4, -5]} brows="up" mouth="smile" tilt={-7} /></>,
    words: [at('Thinking of you', ['Pacifico', 'green'], 32)],
  },
  himhome: {
    drawing: <Person who="kiran" cloth={NAVY} eyes="open" brows="sad" mouth="flat" tilt={5} front={[arm('r', [216, 198], [206, 148], 'call', 4, { className: 'st-shake' })]} />,
    words: [at('Reached home?', ['Lilita One', 'blue'], 33)],
  },
  himkiss: {
    drawing: <Person who="max" wear="shirt" cloth={PINK} eyes="shut" brows="up" mouth="kiss" tilt={7} move="st-bob" front={[arm('r', [218, 208], [200, 172], 'point', -34)]} />,
    words: [at('One kiss?', ['Pacifico', 'pink'], 43)],
  },
  himrose: {
    drawing: <Person who="bunty" wear="tux" cloth={NAVY} eyes="open" brows="up" mouth="smile" tilt={-5} front={[arm('r', [216, 214], [204, 182], 'grip', -4)]} over={<Rose at={[208, 126]} tilt={6} />} />,
    words: [at('Only you', ['Pacifico', 'red'], 44, 245, { x: 112 })],
  },
  himhere: {
    drawing: <Person who="arjun" cloth={GREEN} eyes="happy" mouth="smile" tilt={5} move="st-breathe" back={[arm('l', [30, 196], [16, 150], 'palm', -30), arm('r', [210, 196], [224, 150], 'palm', 30)]} />,
    words: [at('Come here, you', ['Chewy', 'green'], 35)],
  },

  /* From Her */
  herhey: {
    drawing: <Person who="ruby" cloth={RED} eyes="wink" brows="up" mouth="smile" tilt={6} front={[arm('l', [28, 194], [40, 138], 'palm', -12, { className: 'st-wave' })]} />,
    words: [at('Hey, handsome', ['Pacifico', 'red'], 33)],
  },
  herblush: {
    drawing: <Person who="malar" cloth={ORANGE} eyes="shut" brows="up" mouth="smile" tilt={-7} move="st-bob" front={onCheeks} />,
    words: [at('You’re so cute', ['Chewy', 'orange'], 37)],
  },
  hermine: {
    drawing: <Person who="sitara" cloth={VIOLET} eyes="open" brows="up" mouth="smirk" tilt={6} front={[arm('r', [216, 206], [210, 160], 'point', 6, { className: 'st-pop' })]} />,
    words: [at('You’re mine', ['Pacifico', 'purple'], 37)],
  },
  herkiss: {
    drawing: <><Person who="simi" wear="kurti" cloth={TEAL} eyes="wink" brows="up" mouth="kiss" tilt={-7} /><Heart at={[206, 92]} size={1.7} tilt={12} className="st-float" /></>,
    words: [at('Muaaah!', ['Pacifico', 'pink'], 46)],
  },
  hereat: {
    drawing: <Person who="ammu" cloth={GREEN} eyes="open" brows="doubt" mouth="smile" tilt={-5} front={[arm('r', [216, 194], [208, 140], 'point', 6, { className: 'st-wave' })]} />,
    words: [at('Did you eat?', ['Lilita One', 'green'], 39)],
  },
  herwhere: {
    drawing: <Person who="bhoomi" cloth={BLUE} eyes="open" look={[-5, 0]} brows="sad" mouth="flat" tilt={6} front={[arm('l', [28, 206], [28, 156], 'palm', -34)]} />,
    words: [at('Where are you?', ['Chewy', 'blue'], 35)],
  },
  hercall: {
    drawing: <Person who="meenu" cloth={YELLOW} eyes="teary" brows="sad" mouth="smile" tilt={-5} front={[arm('l', [24, 198], [34, 148], 'call', -4, { className: 'st-shake' })]} />,
    words: [at('Call me, na', ['Chewy', 'orange'], 42)],
  },
  herdream: {
    drawing: <><Zs at={[190, 56]} /><Person who="ammu" wear="hoodie" cloth={VIOLET} eyes="shut" mouth="smile" tilt={-8} move="st-breathe" /></>,
    words: [at('Dream of me', ['Pacifico', 'purple'], 37)],
  },
  herhold: {
    drawing: <Person who="bhoomi" wear="hoodie" cloth={ROSE} eyes="teary" brows="sad" mouth="smile" tilt={5} back={[arm('l', [30, 196], [16, 150], 'palm', -30), arm('r', [210, 196], [224, 150], 'palm', 30)]} />,
    words: [at('Hold me', ['Pacifico', 'pink'], 47)],
  },
  herheart: {
    drawing: <Person who="malar" cloth={RED} eyes="happy" brows="up" mouth="grin" tilt={-6} front={[arm('r', [214, 208], [202, 166], 'palm', 6)]} over={<Heart at={[204, 126]} size={2} tilt={8} className="st-pop" />} />,
    words: [at('Take my heart', ['Pacifico', 'red'], 34)],
  },
} satisfies Partial<Record<StickerId, Scene>>;
