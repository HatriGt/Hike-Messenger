import type { StickerId } from '../../stickers';
import { Bruno, DogHead, FUR } from './bruno';
import { at, BLUE, GREEN, Heart, ORANGE, PINK, RED, type Scene, Stroke, TEAL, VIOLET } from './parts';
import { arm, Person } from './person';
import { Burst, Confetti, Cup, Glasses, PartyHat, Star, Tears, Zs } from './things';

/** Meenu, Bunty and Bruno, who have a face for everything. */
export const GANG = {
  /* Meenu */
  meenuhi: {
    drawing: <Person who="meenu" cloth={PINK} eyes="happy" brows="up" mouth="grin" tilt={-5} front={[arm('r', [208, 168], [200, 112], 'palm', 12, { className: 'st-wave' })]} />,
    words: [at('Hey!', ['Chewy', 'orange'], 60, 245, { x: 104 })],
  },
  meenuyes: {
    drawing: <Person who="meenu" cloth={TEAL} eyes="wink" brows="up" mouth="grin" tilt={6} front={[arm('l', [40, 186], [48, 132], 'thumb', -6, { className: 'st-bob' })]} />,
    words: [at('Haan ji!', ['Chewy', 'pink'], 47, 245)],
  },
  meenuno: {
    drawing: <Person who="meenu" cloth={ORANGE} eyes="half" brows="doubt" mouth="flat" tilt={-6} move="st-shake" front={[arm('r', [206, 176], [204, 118], 'point', 4, { className: 'st-wave' })]} />,
    words: [at('Nahi!', ['Lilita One', 'red'], 52, 245, { x: 108 })],
  },
  meenunamaste: {
    drawing: (
      <Person who="meenu" cloth={VIOLET} eyes="shut" brows="calm" mouth="smile" move="st-breathe" place="translate(0 -4)"
        front={[arm('l', [62, 216], [112, 206], 'grip', 62), arm('r', [178, 216], [128, 206], 'grip', -62)]}
        over={<g><path d="M120 144q-13 14-13 34v22q0 8 13 8t13-8v-22q0-20-13-34Z" fill="#ffcda4" stroke="#d18a5f" strokeWidth="2.500" strokeLinejoin="round" /><path d="M120 150v50" stroke="#d18a5f" strokeWidth="2.500" className="inner" /></g>} />
    ),
    words: [at('Namaste', ['Pacifico', 'pink'], 41, 245)],
  },
  meenuhaww: {
    drawing: (
      <><Burst at={[120, 112]} from={-58} to={58} near={96} far={112} count={5} color="#ff3d6e" /><Person who="meenu" cloth={BLUE} eyes="wide" brows="up" mouth="yawn" move="st-pop" place="translate(12 22) scale(.9)"
        front={[arm('l', [50, 190], [70, 152], 'palm', 12), arm('r', [190, 190], [170, 152], 'palm', -12)]} /></>
    ),
    words: [at('Hai Rabba!', ['Bangers', 'purple'], 45, 245)],
  },
  meenulol: {
    drawing: <Person who="meenu" cloth={ORANGE} eyes="squeeze" brows="up" mouth="grin" tilt={-12} move="st-jump" front={[arm('l', [46, 214], [92, 214], 'palm', 70), arm('r', [208, 180], [190, 142], 'palm', -30)]} extra={<g className="st-drop"><path d="M74 96q-16 6-15 15 1 7 8 6 8-2 7-21ZM166 96q16 6 15 15-1 7-8 6-8-2-7-21Z" fill="#5cc8ff" /></g>} />,
    words: [at('Hahaha', ['Chewy', 'teal'], 52, 245)],
  },
  meenucry: {
    drawing: <Person who="meenu" cloth={VIOLET} eyes="shut" brows="sad" mouth="wail" tilt={4} move="st-breathe" extra={<Tears />} front={[arm('l', [40, 190], [64, 140], 'fist', 24), arm('r', [200, 190], [176, 140], 'fist', -24)]} />,
    words: [at('Kyuuun?', ['Chewy', 'blue'], 49, 245)],
  },
  meenuangry: {
    drawing: (
      <><g className="st-steam"><Stroke d="M52 58q-18-6-14-22 4-14 20-8M188 58q18-6 14-22-4-14-20-8" color="#b8c6d6" width={10} /></g><Person who="meenu" cloth={RED} eyes="open" brows="angry" mouth="teeth" move="st-shake" front={[arm('l', [36, 206], [86, 222], 'fist', 82), arm('r', [204, 206], [154, 222], 'fist', -82)]} extra={<g className="inner"><ellipse cx="120" cy="116" rx="40" ry="16" fill="#ff2b2b" opacity=".16" /></g>} /></>
    ),
    words: [at('Gussa!', ['Bangers', 'red'], 52, 245)],
  },
  meenulove: {
    drawing: <><Heart at={[30, 64]} size={1.5} tilt={-16} className="st-float" /><Heart at={[212, 46]} size={1.9} tilt={14} className="st-float" /><Person who="meenu" cloth={PINK} eyes="hearts" brows="up" mouth="grin" move="st-bob" front={[arm('l', [46, 210], [86, 204], 'palm', 58), arm('r', [194, 210], [154, 204], 'palm', -58)]} /></>,
    words: [at('Love you', ['Pacifico', 'red'], 40, 245)],
  },
  meenukiss: {
    drawing: <><Person who="meenu" cloth={TEAL} eyes="wink" brows="up" mouth="kiss" tilt={-7} front={[arm('r', [204, 196], [176, 158], 'palm', -8)]} /><Heart at={[196, 88]} size={1.4} tilt={12} className="st-float" /><Heart at={[218, 50]} size={2} tilt={18} className="st-float" /></>,
    words: [at('Mwaah!', ['Pacifico', 'pink'], 43, 245, { x: 112 })],
  },
  meenuslay: {
    drawing: <><Star at={[28, 60]} size={1.4} /><Star at={[214, 40]} size={1.8} /><Star at={[222, 112]} /><Person who="meenu" cloth={VIOLET} mouth="smirk" tilt={8} extra={<Glasses />} front={[arm('l', [34, 196], [58, 140], 'two', -14)]} /></>,
    words: [at('Ekdum hit', ['Bangers', 'gold'], 45, 245)],
  },
  meenuchai: {
    drawing: <Person who="meenu" cloth={GREEN} eyes="happy" brows="up" mouth="smile" tilt={-4} front={[arm('r', [206, 212], [180, 178], 'grip', -10)]} over={<><Cup at={[196, 150]} /><g className="inner"><Stroke d="M176 156h16M177 165h15" color="#ffcda4" width={8.500} /></g></>} />,
    words: [at('Chai?', ['Chewy', 'brown'], 54, 245, { x: 98 })],
  },
  meenunight: {
    drawing: (
      <><Zs at={[186, 58]} /><Person who="meenu" cloth={BLUE} eyes="shut" brows="calm" mouth="smile" tilt={-9} move="st-breathe"
        front={[arm('l', [40, 208], [58, 172], 'palm', 34)]}
        extra={<g><path d="M78 62Q120 40 162 62L160 78Q120 58 80 78Z" fill="#ffd23f" stroke="#e0a100" strokeWidth="2.500" strokeLinejoin="round" /><path d="M96 60v8M108 56v8M132 56v8M144 60v8" stroke="#e0a100" strokeWidth="3" strokeLinecap="round" className="inner" /></g>} /></>
    ),
    words: [at('Good night', ['Chewy', 'purple'], 41, 245)],
  },
  meenucall: {
    drawing: <><Burst at={[190, 104]} from={0} to={90} near={36} far={49} count={4} color="#1ea7ff" /><Person who="meenu" cloth={ORANGE} eyes="wink" brows="up" mouth="grin" tilt={5} front={[arm('r', [212, 182], [184, 132], 'call', -20, { className: 'st-shake' })]} /></>,
    words: [at('Call me!', ['Lilita One', 'teal'], 45, 245, { x: 112 })],
  },
  meenushh: {
    drawing: <Person who="meenu" cloth={PINK} eyes="open" look={[4, 0]} brows="angry" mouth="o" tilt={-3} front={[arm('r', [186, 212], [130, 178], 'point', -4)]} />,
    words: [at('Chup!', ['Bangers', 'pink'], 54, 245, { x: 110 })],
  },
  meenuplease: {
    drawing: (
      <Person who="meenu" cloth={TEAL} eyes="teary" brows="sad" mouth="sad" tilt={5} move="st-breathe" place="translate(0 -4)"
        front={[arm('l', [62, 216], [110, 200], 'fist', 42), arm('r', [178, 216], [130, 200], 'fist', -42)]} />
    ),
    words: [at('Pleeease', ['Chewy', 'purple'], 45, 245)],
  },

  /* Bunty */
  buntyhi: {
    drawing: <Person who="bunty" cloth={BLUE} eyes="open" brows="up" mouth="grin" tilt={5} front={[arm('l', [34, 172], [42, 116], 'palm', -10, { className: 'st-wave' })]} />,
    words: [at('Oye!', ['Bangers', 'gold'], 59, 245, { x: 130 })],
  },
  buntybro: {
    drawing: <><Burst at={[196, 118]} from={-40} to={50} near={34} far={48} count={4} /><Person who="bunty" cloth={ORANGE} eyes="wink" brows="up" mouth="grin" tilt={-5} front={[arm('r', [212, 194], [196, 142], 'fist', 14, { className: 'st-pop' })]} /></>,
    words: [at('Bhaaai!', ['Lilita One', 'blue'], 49, 245, { x: 108 })],
  },
  buntydone: {
    drawing: <Person who="bunty" cloth={GREEN} eyes="happy" brows="up" mouth="grin" move="st-bob" front={[arm('l', [30, 196], [44, 142], 'thumb', -8), arm('r', [210, 196], [196, 142], 'thumb', 8)]} />,
    words: [at('Ho gaya!', ['Lilita One', 'orange'], 43, 245)],
  },
  buntyno: {
    drawing: <Person who="bunty" cloth={RED} eyes="shut" brows="angry" mouth="flat" move="st-shake" front={[arm('l', [70, 226], [150, 168], 'palm', 36), arm('r', [170, 226], [90, 168], 'palm', -36)]} />,
    words: [at('Bilkul nahi', ['Bangers', 'red'], 43, 245)],
  },
  buntywhat: {
    drawing: <><Person who="bunty" cloth={VIOLET} eyes="wide" brows="doubt" mouth="flat" tilt={9} front={[arm('l', [30, 208], [34, 160], 'palm', -34), arm('r', [210, 208], [206, 160], 'palm', 34)]} /></>,
    words: [at('Matlab?', ['Chewy', 'gold'], 50, 245)],
  },
  buntylol: {
    drawing: <Person who="bunty" cloth={ORANGE} eyes="squeeze" brows="up" mouth="grin" tilt={12} move="st-jump" front={[arm('l', [42, 212], [88, 214], 'palm', 70), arm('r', [202, 176], [184, 138], 'fist', -20)]} extra={<g className="st-drop"><path d="M74 96q-16 6-15 15 1 7 8 6 8-2 7-21ZM166 96q16 6 15 15-1 7-8 6-8-2-7-21Z" fill="#5cc8ff" /></g>} />,
    words: [at('Mar gaya', ['Bangers', 'teal'], 49, 245)],
  },
  buntycry: {
    drawing: <Person who="bunty" cloth={BLUE} eyes="teary" brows="sad" mouth="wail" move="st-breathe" extra={<Tears />} />,
    words: [at('Kat gaya', ['Chewy', 'blue'], 49, 245)],
  },
  buntymoney: {
    drawing: (
      <Person who="bunty" cloth={GREEN} eyes="half" brows="sad" mouth="sad" tilt={-6}
        front={[arm('r', [212, 204], [190, 156], 'grip', 6)]}
        over={<g transform="translate(192 118) rotate(10)"><path d="M-22-14h40q6 0 6 6v26q0 6-6 6h-40q-6 0-6-6V-8q0-6 6-6Z" fill="#9a5a26" stroke="#6b3a12" strokeWidth="3" /><path d="M-26-2h48" stroke="#6b3a12" strokeWidth="3" className="inner" /><circle cx="14" cy="8" r="4" fill="#ffc933" className="inner" /><g className="st-float"><Stroke d="M-10-22q-8-8 0-14M8-24q8-8 2-14" color="#a9bccf" width={4} /></g></g>} />
    ),
    words: [at('Paise nahi', ['Lilita One', 'green'], 40, 245)],
  },
  buntycool: {
    drawing: <><Star at={[30, 52]} size={1.4} /><Star at={[212, 64]} size={1.6} /><Person who="bunty" cloth={VIOLET} mouth="smirk" tilt={-6} extra={<Glasses />} front={[arm('l', [60, 224], [148, 208], 'palm', 78), arm('r', [180, 226], [96, 204], 'palm', -78)]} /></>,
    words: [at('Apna time', ['Bangers', 'gold'], 45, 245)],
  },
  buntyparty: {
    drawing: <><Confetti /><Person who="bunty" cloth={RED} eyes="happy" brows="up" mouth="grin" move="st-jump" place="translate(12 24) scale(.9)" back={[arm('l', [28, 170], [30, 104], 'fist', -10), arm('r', [212, 170], [210, 104], 'fist', 10)]} extra={<PartyHat at={[122, 30]} tilt={6} />} /></>,
    words: [at('Party!', ['Chewy', 'pink'], 56, 245)],
  },
  buntysleep: {
    drawing: <><Zs at={[186, 60]} /><Person who="bunty" cloth={TEAL} eyes="half" brows="sad" mouth="yawn" tilt={-7} move="st-breathe" front={[arm('l', [32, 196], [66, 154], 'palm', 26)]} /></>,
    words: [at('Neend…', ['Chewy', 'purple'], 52, 245)],
  },
  buntyrespect: {
    drawing: <Person who="bunty" cloth={ORANGE} eyes="open" brows="angry" mouth="smirk" front={[arm('r', [222, 172], [176, 92], 'palm', -52, { className: 'st-pop' })]} />,
    words: [at('Salute!', ['Lilita One', 'red'], 50, 245, { x: 112 })],
  },

  /* Bruno */
  dogyes: {
    drawing: <Bruno ears="up" eyes="happy" brows="up" mouth="grin" move="st-jump" place="translate(14 18) scale(.88)" left={{ to: [40, 120], via: [54, 160] }} right={{ to: [200, 120], via: [186, 160] }} />,
    words: [at('Yes!', ['Bangers', 'green'], 63, 245)],
  },
  dogthanks: {
    drawing: (
      <Bruno eyes="happy" mouth="smile" tilt={-5} move="st-bob" left={{ to: [108, 184] }} right={{ to: [134, 186] }}
        held={<g transform="translate(152 150)"><Stroke d="M-26 42Q-10 20 0 0" color="#2f9e4f" width={6} /><g>{[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cy="-13" r="10.500" fill="#ff5c93" transform={`rotate(${turn} 0 0)`} />)}<circle r="8" fill="#ffd23f" /></g></g>} />
    ),
    words: [at('Thank you', ['Chewy', 'purple'], 43, 245)],
  },
  dogsorry: {
    drawing: (
      <Bruno eyes="teary" brows="sad" mouth="sad" tilt={7} move="st-breathe" left={{ to: [62, 180], via: [60, 172] }} right={{ to: [178, 180], via: [180, 172] }}
        held={<><rect x="48" y="178" width="144" height="54" rx="10" fill="#fff8e6" stroke="#e2a24c" strokeWidth="5" transform="rotate(-3 120 200)" /></>} />
    ),
    words: [at('I’m sorry', ['Chewy', 'blue'], 37, 217, { tilt: -3, bend: 0 })],
  },
  dogmiss: {
    drawing: <Bruno eyes="teary" brows="sad" mouth="smile" tilt={-6} move="st-breathe" left={{ to: [94, 184] }} right={{ to: [146, 184] }} held={<Heart at={[120, 190]} size={3.3} className="st-pop" />} />,
    words: [at('Miss you', ['Pacifico', 'pink'], 40, 245)],
  },
  dogsleepy: {
    drawing: (
      <><Zs at={[190, 62]} />
        <path d="M60 180q74-34 128 4 28 22 12 44H54Q22 206 60 180Z" fill={FUR.brown} stroke={FUR.dark} strokeWidth="3" />
        <path d="M30 206q-8 26 14 28h160q22-4 12-28Z" fill="#4c7dff" stroke="#2f56c9" strokeWidth="3" strokeLinejoin="round" />
        <g className="st-breathe"><g transform="translate(-2 58) scale(.92)" style={{ '--lid': '#e8cfae' } as React.CSSProperties}><DogHead eyes="shut" mouth="o" /></g></g></>
    ),
    words: [at('So sleepy', ['Chewy', 'purple'], 43, 245)],
  },
  doghungry: {
    drawing: (
      <Bruno ears="up" eyes="open" look={[0, 4]} brows="up" mouth="tongue" move="st-bob" place="translate(14 18) scale(.88)" left={{ to: [70, 182], via: [66, 178] }} right={{ to: [170, 182], via: [174, 178] }}
        held={<g><path d="M74 180q8-20 24-10 10-18 26-2 14-14 24 0 14-8 20 12Z" fill="#9a5526" stroke="#6b3a12" strokeWidth="3" strokeLinejoin="round" /><path d="M66 180h108l-10 34q-2 8-10 8H86q-8 0-10-8Z" fill="#ff5a4d" stroke="#c22a24" strokeWidth="3" strokeLinejoin="round" /></g>} />
    ),
    words: [at('Khana?', ['Lilita One', 'orange'], 52, 245)],
  },
  doghi: {
    drawing: <Bruno eyes="open" brows="up" mouth="grin" tilt={6} right={{ to: [212, 134], via: [196, 176], className: 'st-wave' }} left={{ to: [92, 206] }} />,
    words: [at('Hello!', ['Chewy', 'orange'], 52, 245, { x: 110 })],
  },
  dogmorning: {
    drawing: <><circle cx="184" cy="60" r="34" fill="#ffc21a" /><Burst at={[184, 60]} near={44} far={56} count={12} color="#ff9a1f" /><Bruno eyes="happy" brows="up" mouth="smile" tilt={-4} place="translate(2 14) scale(.92)" left={{ to: [104, 188] }} right={{ to: [150, 192] }} held={<Cup at={[128, 180]} />} /></>,
    words: [at('Morning!', ['Lilita One', 'blue'], 46, 245)],
  },
  doglove: {
    drawing: <><Heart at={[30, 40]} size={1.4} tilt={-14} className="st-float" /><Heart at={[212, 30]} size={1.7} tilt={14} className="st-float" /><Bruno eyes="hearts" brows="up" mouth="grin" move="st-bob" left={{ to: [98, 196] }} right={{ to: [142, 196] }} /></>,
    words: [at('Love you', ['Pacifico', 'red'], 41, 245)],
  },
  dogangry: {
    drawing: <><g className="st-steam"><Stroke d="M44 40q-18-4-16-18 4-14 20-8M196 40q18-4 16-18-4-14-20-8" color="#b8c6d6" width={9} /></g><Bruno eyes="open" brows="angry" mouth="teeth" move="st-shake" left={{ to: [58, 206], via: [48, 184] }} right={{ to: [182, 206], via: [192, 184] }} /></>,
    words: [at('Grrrr!', ['Bangers', 'red'], 56, 245)],
  },
  dogcry: {
    drawing: <><ellipse cx="120" cy="226" rx="104" ry="13" fill="#8fd6ff" /><Bruno eyes="shut" brows="sad" mouth="wail" move="st-breathe" extra={<Tears y={92} />} /></>,
    words: [at('Waaaah', ['Chewy', 'blue'], 50, 245)],
  },
  dogparty: {
    drawing: <><Confetti /><Bruno ears="up" eyes="happy" brows="up" mouth="grin" move="st-jump" place="translate(16 28) scale(.86)" left={{ to: [38, 128], via: [52, 164] }} right={{ to: [202, 128], via: [188, 164] }} extra={<PartyHat at={[120, 26]} />} /></>,
    words: [at('Woohoo!', ['Bangers', 'pink'], 52, 245)],
  },
  dogbye: {
    drawing: (
      <Bruno eyes="happy" brows="up" mouth="grin" tilt={-6} left={{ to: [30, 134], via: [44, 176], className: 'st-wave' }} right={{ to: [186, 178], via: [186, 160] }}
        over={<g><path d="M172 192v-8q0-6 6-6h18q6 0 6 6v8" fill="none" stroke="#7a3d0c" strokeWidth="6" /><rect x="152" y="190" width="70" height="44" rx="9" fill="#ff8a2b" stroke="#c25405" strokeWidth="3" /><path d="M168 191v42M206 191v42" stroke="#c25405" strokeWidth="5" className="inner" /></g>} />
    ),
    words: [at('Bye!', ['Chewy', 'teal'], 54, 245, { x: 92 })],
  },
  dogwhat: {
    drawing: <><g className="st-bob"><Stroke d="M196 26q2-16 17-15 16 2 14 17-2 10-12 14-5 3-5 11M210 68v.1" color="#8b4dff" width={10} /></g><Bruno ears="down" eyes="open" look={[4, -4]} brows="doubt" mouth="o" tilt={-16} /></>,
    words: [at('Kya hua?', ['Lilita One', 'purple'], 44, 245)],
  },
  dogjob: {
    drawing: <><Star at={[30, 50]} size={1.5} /><Star at={[214, 44]} size={1.7} /><Bruno eyes="wink" brows="up" mouth="grin" tilt={5} left={{ to: [104, 182] }} right={{ to: [140, 186] }} held={<g transform="translate(120 176)"><path d="M-14 6L-24 44l13-6 8 12 6-40ZM14 6l10 38-13-6-8 12-6-40Z" fill="#1ea7ff" /><circle r="25" fill="#ffc21a" stroke="#d98a00" strokeWidth="4" /><path d="M0-14l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#fff" className="inner" /></g>} /></>,
    words: [at('Shabash!', ['Lilita One', 'orange'], 45, 245)],
  },
  dogcool: {
    drawing: <Bruno mouth="smirk" tilt={-7} extra={<Glasses y={80} gap={23} />} left={{ to: [58, 198], via: [48, 180] }} right={{ to: [182, 198], via: [192, 180] }} />,
    words: [at('No tension', ['Bangers', 'blue'], 45, 245)],
  },
} satisfies Partial<Record<StickerId, Scene>>;
