# Image Composer Pro

A layered photo, meme and before-and-after editor for the phone. Everything runs on the device: no account, no keys, no uploads. It works offline after the first visit.

## What is where
- `index.html` is the page. `app/app.js` is the editor, `app/engine.js` draws projects, `app/text.js` draws text, `app/animate.js` makes GIFs and videos.
- `app/fonts/` holds open-license fonts (see `LICENSES.txt`). `stickers/` holds the 42 originals.
- **Stickers → Flags** includes all 50 U.S. states, five U.S. territories, and 197 country and national flags. Search by name or code; the pack is cached for offline use. Sources: [Flag artwork credits](stickers/flags/CREDITS.md).
- `sw.js` keeps a copy for offline use. It always tries the newest code first. Bump `cacheName` when pictures or fonts change.

## Saved work
Projects live in the browser's own storage on each device, in the same place the earlier version used, so older projects open as they were. Pictures over about 8.5 megapixels are kept as a smaller working copy. Use Projects, then Back up this project, for anything that matters.

## Stickers
Emoji are Microsoft Fluent Emoji (3D) and icons are Phosphor. Country flags are flag-icons. All are MIT licensed; keep `emoji/LICENSE.txt` and `icons/LICENSE.txt` with them. Brand logos in the icon set were left out.

Meme entries link to their original sites and are not copied here. Check the source before using one. The offline pack installs from Stickers, Memes.

## Test
Serve this folder (`python -m http.server 8770`) and run `python tests/smoke.py`. Needs Playwright with Chromium, and Pillow. This is not a physical iPhone test.
