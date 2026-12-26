# Drawn stickers

Everything in `src/assets/stickers` with a dash in its name is made here. The others are cut from supplied artwork.

1. Put the fonts named in `letters.mjs` (Google Fonts, open licences) in `fonts/`, and the wordless Bruno and Babe pictures in `base/`.
2. `npm i opentype.js @resvg/resvg-js`, then `node make.mjs art.mjs [names]` draws into `png/`.
3. `python edge.py out sheet.png 9 [names]` (needs pillow, numpy, scipy) adds the white edge and saves the `.webp` files.

`art.mjs` holds each sticker's label, search words and design. The labels and words are copied into `src/stickers.ts`.
