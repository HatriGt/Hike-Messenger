# Drawn stickers

Everything in `art.mjs` is made here. The others are cut from supplied artwork. `sheet.py` cuts a sheet of finished stickers apart:
the `kw…` and `mc…` ones came from it, and so did kollywood-vanakkam, -mass, -veralevel, -podadei and -superda.

1. Put the fonts named in `letters.mjs` (Google Fonts, open licences) in `fonts/`, and the wordless Bruno, Babe and Dude pictures in `base/`.
   `cut.py` cuts the Dude sheet (`src/dude.png`) into `png4/`, and its wordless pictures into `base/`.
2. `npm i opentype.js @resvg/resvg-js`, then `node make.mjs art.mjs [names]` draws into `png/`.
3. `python edge.py out sheet.png 9 [names]` (needs pillow, numpy, scipy) adds the white edge and saves the `.webp` files.

`art.mjs` holds each sticker's label, search words and design. The labels and words are copied into `src/stickers.ts`.

## Stickers while typing

`src/meaning.ts` finds stickers by what a message means. It reads `src/assets/meaning.bin`, a list of 10,000
common English words with 48 numbers each. To make it again:

1. Put `model.safetensors` and `tokenizer.json` of [potion-base-8M](https://huggingface.co/minishlab/potion-base-8M)
   (MIT licence) in a folder outside the repo. They are 30 MB, so they are not kept here.
2. `pip install numpy tokenizers wordfreq`
3. `python meaning.py <that folder> ../../src/assets/meaning.bin 10000 48`

The ways to say something are the lines at the top of `src/meaning.ts`. Add one there when a message finds nothing.
