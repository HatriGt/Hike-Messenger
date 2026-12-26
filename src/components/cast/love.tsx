import type { StickerId } from '../../stickers';
import { at, BLUE, GREEN, Heart, ORANGE, PINK, RED, type Scene, TEAL, VIOLET } from './parts';
import { arm, Person, type PersonProps } from './person';
import { Backdrop, Bouquet, Garland, Glasses, Glasses3D, Headphones, Notes, Phone, Popcorn, RingBox, Scooter, Star, Sweat, Umbrella } from './things';

/** Two of them, side by side. */
export const Left = (person: PersonProps) => <Person low={284} place="translate(-10 36) scale(.72)" {...person} />;
export const Right = (person: PersonProps) => <Person low={284} place="translate(78 36) scale(.72)" {...person} />;

const CREAM: [string, string] = ['#fff1d6', '#e0b878'];

/** One love story, scene by scene, and a new pair in each. */
export const LOVE = {
  lovecrush: {
    drawing: (
      <><Backdrop place="hearts" />
        <Left who="rohan" cloth={BLUE} eyes="hearts" brows="up" mouth="tongue" tilt={9} move="st-bob" />
        <Right who="simi" wear="kurti" cloth={PINK} eyes="happy" brows="up" mouth="smile" tilt={9} front={[arm('l', [62, 218], [84, 162], 'palm', 14), arm('r', [178, 218], [156, 162], 'palm', -14)]} />
        <Heart at={[120, 44]} size={1.9} className="st-pop" /></>
    ),
    words: [at('Crush alert!', ['Bangers', 'pink'], 44)],
  },
  loverain: {
    drawing: (
      <><Backdrop place="rain" /><Umbrella at={[120, 38]} />
        <Left who="kathir" cloth={TEAL} eyes="happy" mouth="smile" tilt={8} place="translate(2 60) scale(.62)" front={[arm('r', [206, 206], [186, 160], 'grip', 4)]} />
        <Right who="malar" cloth={ORANGE} eyes="shut" mouth="smile" tilt={-9} place="translate(88 60) scale(.62)" /></>
    ),
    words: [at('Just us two', ['Pacifico', 'blue'], 37)],
  },
  lovepropose: {
    drawing: (
      <><Backdrop place="sunset" />
        <Left who="max" cloth={['#3b4468', '#1c2140']} eyes="open" look={[4, -1]} brows="sad" mouth="grin" tilt={5} place="translate(-14 50) scale(.68)" />
        <Right who="ruby" cloth={RED} eyes="teary" brows="up" mouth="grin" tilt={-6} place="translate(82 32) scale(.72)" move="st-bob" front={[arm('l', [62, 218], [82, 166], 'palm', 14), arm('r', [178, 218], [158, 166], 'palm', -14)]} />
        <RingBox at={[112, 190]} /></>
    ),
    words: [at('Marry me?', ['Pacifico', 'red'], 41)],
  },
  loveride: {
    drawing: (
      <><Backdrop place="sunset" />
        <g className="st-bob">
          <Right who="sitara" wear="kurti" cloth={VIOLET} eyes="happy" brows="up" mouth="grin" tilt={16} place="translate(86 12) scale(.66)" />
          <Left who="arjun" cloth={ORANGE} mouth="smirk" tilt={-4} place="translate(16 18) scale(.72)" low={250} extra={<Glasses />} />
          <Scooter />
        </g></>
    ),
    words: [at('Long drive?', ['Lilita One', 'orange'], 41)],
  },
  lovemovie: {
    drawing: (
      <><Backdrop place="theatre" />
        <Left who="kiran" cloth={BLUE} brows="up" mouth="grin" tilt={6} extra={<Glasses3D />} />
        <Right who="bhoomi" cloth={['#ffb01f', '#d17800']} brows="up" mouth="grin" tilt={-6} extra={<Glasses3D />} />
        <Popcorn at={[120, 192]} size={1.05} /></>
    ),
    words: [at('Movie date?', ['Lilita One', 'gold'], 40)],
  },
  lovecall: {
    drawing: (
      <><Phone at={[62, 118]} tilt={-7} sky="#ffd1e0"><Person who="unni" wear="shirt" cloth={GREEN} eyes="teary" brows="sad" mouth="smile" place="translate(-74 -58) scale(.62)" low={300} /></Phone>
        <Phone at={[178, 118]} tilt={7} sky="#bfe6ff"><Person who="ammu" wear="kurti" cloth={PINK} eyes="teary" brows="sad" mouth="kiss" place="translate(-74 -58) scale(.62)" low={300} /></Phone>
        <Heart at={[120, 74]} size={2.3} className="st-pop" /></>
    ),
    words: [at('Miss you', ['Pacifico', 'pink'], 45)],
  },
  lovesong: {
    drawing: (
      <><Backdrop place="night" />
        <Left who="bunty" cloth={RED} eyes="shut" mouth="smile" tilt={9} move="st-breathe" extra={<Headphones />} />
        <Right who="meenu" cloth={TEAL} eyes="shut" mouth="smile" tilt={-9} move="st-breathe" extra={<Headphones color="#ff5f97" dark="#c2255c" />} />
        <Notes at={[92, 42]} /><Notes at={[146, 34]} color="#ff8ab8" /></>
    ),
    words: [at('Our song', ['Pacifico', 'purple'], 43)],
  },
  lovesorry: {
    drawing: (
      <><Backdrop place="hearts" />
        <Left who="rohan" wear="shirt" cloth={GREEN} eyes="teary" brows="sad" mouth="sad" tilt={7} front={[arm('l', [40, 186], [62, 130], 'fist', 20), arm('r', [200, 186], [178, 130], 'fist', -20)]} />
        <Right who="simi" cloth={VIOLET} eyes="roll" brows="angry" mouth="flat" tilt={10} front={[arm('l', [66, 232], [140, 216], 'palm', 78), arm('r', [174, 232], [100, 214], 'palm', -78)]} /></>
    ),
    words: [at('Sorry, baby', ['Chewy', 'blue'], 42)],
  },
  lovenight: {
    drawing: (
      <><Backdrop place="night" />
        <Left who="max" wear="hoodie" cloth={BLUE} eyes="shut" mouth="kiss" tilt={20} place="translate(-4 16) scale(.72)" low={312} />
        <Right who="ruby" wear="hoodie" cloth={['#ff9cc0', '#e0588c']} eyes="shut" mouth="smile" tilt={-10} place="translate(72 52) scale(.7)" move="st-breathe" />
        <Heart at={[136, 38]} size={1.3} tilt={10} className="st-float" /></>
    ),
    words: [at('Good night, love', ['Pacifico', 'purple'], 31)],
  },
  lovehug: {
    drawing: (
      <><Backdrop place="hearts" />
        <Left who="kiran" wear="hoodie" cloth={ORANGE} eyes="happy" mouth="smile" tilt={13} place="translate(-6 22) scale(.74)" low={300} />
        <Right who="meenu" wear="hoodie" cloth={['#ff6f9f', '#cf3a70']} eyes="shut" mouth="smile" tilt={-13} place="translate(66 38) scale(.74)" front={[arm('l', [70, 246], [34, 210], 'palm', -62)]} />
        <Heart at={[118, 28]} size={1.4} className="st-pop" /></>
    ),
    words: [at('Hug me tight', ['Chewy', 'orange'], 40)],
  },
  lovejealous: {
    drawing: (
      <><Backdrop place="bang" />
        <Left who="arjun" cloth={BLUE} eyes="wide" look={[3, 0]} brows="sad" mouth="teeth" tilt={-7} place="translate(-18 44) scale(.7)" move="st-shake" extra={<><Sweat at={[60, 66]} /><Sweat at={[184, 74]} /></>} />
        <Right who="sitara" cloth={PINK} eyes="open" look={[-5, 0]} brows="angry" mouth="flat" tilt={-4} place="translate(74 26) scale(.76)" front={[arm('l', [52, 226], [56, 176], 'grip', -10)]}
          over={<g transform="translate(46 146) rotate(-14)"><rect x="-17" y="-30" width="34" height="58" rx="7" fill="#23262f" /><g className="inner"><rect x="-13" y="-24" width="26" height="46" rx="3" fill="#bfe6ff" /><Heart at={[0, -4]} size={0.8} /><path d="M-7 13H7" stroke="#0a75c2" strokeWidth="4" strokeLinecap="round" /></g></g>} /></>
    ),
    words: [at('Who is she?!', ['Bangers', 'red'], 43)],
  },
  lovewedding: {
    drawing: (
      <><Backdrop place="gold" />
        <Left who="kathir" wear="sherwani" cloth={CREAM} eyes="happy" brows="up" mouth="grin" tilt={5} over={<Garland />} />
        <Right who="malar" cloth={RED} plus={['tikka']} eyes="shut" mouth="smile" tilt={-7} over={<Garland />} />
        <Star at={[120, 34]} size={1.5} color="#fff6d0" /></>
    ),
    words: [at('Forever us', ['Pacifico', 'red'], 41)],
  },
  loveflowers: {
    drawing: (
      <><Heart at={[34, 60]} size={1.4} tilt={-14} className="st-float" /><Heart at={[208, 48]} size={1.8} tilt={14} className="st-float" />
        <Person who="rohan" wear="shirt" cloth={BLUE} eyes="wink" brows="up" mouth="smirk" tilt={-5} front={[arm('l', [54, 222], [66, 196], 'grip', 20)]} over={<Bouquet at={[72, 164]} />} /></>
    ),
    words: [at('For my girl', ['Pacifico', 'pink'], 39, 247)],
  },
} satisfies Partial<Record<StickerId, Scene>>;
