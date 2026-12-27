# Drawn stickers

Everything in `art.mjs` is made here. The others are cut from supplied artwork. `sheet.py` cuts a sheet of finished stickers apart:
the `kw…` and `mc…` ones came from it, and so did kollywood-vanakkam, -mass, -veralevel, -podadei and -superda. ChatGPT drew Tollywood, Filmy, Mollywood, Sandalwood and Match Day (see below).

1. Put the fonts named in `letters.mjs` (Google Fonts, open licences) in `fonts/`, and the wordless Bruno, Babe and Dude pictures in `base/`.
   `cut.py` cuts the Dude sheet (`src/dude.png`) into `png4/`, and its wordless pictures into `base/`.
2. `npm i opentype.js @resvg/resvg-js`, then `node make.mjs art.mjs [names]` draws into `png/`.
3. `python edge.py out sheet.png 9 [names]` (needs pillow, numpy, scipy) adds the white edge and saves the `.webp` files.

`art.mjs` holds each sticker's label, search words and design. The labels and words are copied into `src/stickers.ts`.

## Stickers from ChatGPT

`python ask.py machan mccoffee "Coffee time!" "sipping coffee, eyes closed"` draws a new one of our character into `png/`,
using stickers we already have as its reference. Then run `edge.py` as in step 3. It needs the ChatGPT-Web2API server running.

`python ask-sheet.py machan list.txt 4` draws a whole pack at once and cuts it apart into `png/`. Each line of the list is
`name|words|what he is doing`. 6 in 3 columns come out sharpest; 16 in 4 columns are a little softer.
For other people, use `people` instead of `machan` and describe each of them on a line that starts with `#`: `# Maya: woman, auburn waves, …`.
With `stars` the `#` lines name film actors, drawn as cartoons. For packs without people, name a few of the pack's own stickers
to follow: `like:quick-lol,quick-ok`. Use at most 9 lines in 3 columns, or 12 in 4. More than that touch each other.

## Stickers while typing

`src/meaning.ts` finds stickers by what a message means. It reads `src/assets/meaning.bin`, a list of 10,000
common English words with 48 numbers each. To make it again:

1. Put `model.safetensors` and `tokenizer.json` of [potion-base-8M](https://huggingface.co/minishlab/potion-base-8M)
   (MIT licence) in a folder outside the repo. They are 30 MB, so they are not kept here.
2. `pip install numpy tokenizers wordfreq`
3. `python meaning.py <that folder> ../../src/assets/meaning.bin 10000 48`

The ways to say something are the lines at the top of `src/meaning.ts`. Add one there when a message finds nothing.
