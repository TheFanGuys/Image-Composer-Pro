# Image Composer Pro

A layered photo, meme and before-and-after editor for the phone. Everything runs on the device: no account, no keys, no uploads. It works offline after the first visit.

## What is where
- `index.html` is the page. `app/app.js` is the editor, `app/engine.js` draws projects, `app/text.js` draws text, `app/animate.js` makes GIFs and videos.
- `app/fonts/` holds open-license fonts (see `LICENSES.txt`). `stickers/` holds the 42 originals.
- `sw.js` keeps a copy for offline use. It always tries the newest code first. Bump `cacheName` when pictures or fonts change.

## Brand, batches and curves
- **Brand** (bottom bar): one logo, up to six colors and a font, kept on this device under the `brand` key in the `projects` store. It is not part of a project backup.
- **Templates**: Projects, then Save as template; use them under New project. Kept in the `templates` list of the `projects` store.
- **Brand file** (Brand): carries the logo, colors, font and templates to another device.
- **Many photos at once** (Brand or Export): stamps the logo, a job name and each photo's own camera date, or this design, on up to 30 photos. The photos stay in memory only.
- **Draw**: pen, arrow, line, circle, box and notes on top of the picture. Every mark stays a layer that can be moved, recolored or deleted.
- **Hide** (photo): blur, blocks or a solid cover over plates, faces and paperwork. Spots are part of the photo layer and are burned into exports. Project backups still hold the original photo.
- **Every size at once** (Export): makes each canvas size in one go, in the file type picked in Export.
- **Curve** (text): bends words into an arch, smile or circle. Side handles on a shape stretch it one way at a time.

## Saved work
Projects live in the browser's own storage on each device, in the same place the earlier version used, so older projects open as they were. Pictures over about 8.5 megapixels are kept as a smaller working copy. Use Projects, then Back up this project, for anything that matters.

## Stickers
Emoji: Microsoft Fluent 3D (MIT) and Google Noto (Apache 2.0). Flags: flag-icons and circle-flags (MIT). Icons: Phosphor (MIT), Material Design Icons (Apache 2.0), state outlines from the U.S. Census,, a faith set from several free packs, and game-icons.net (CC BY 3.0, credit required). The `faith-*` stickers were drawn for this app; wording is King James Version. Keep `emoji/LICENSE.txt` and `icons/LICENSE.txt` with them.

Meme entries link to their original sites and are not copied here. Check the source before using one. The offline pack installs from Stickers, Memes.

## Test
Serve this folder (`python -m http.server 8770`) and run `python tests/smoke.py`. Needs Playwright with Chromium, and Pillow. This is not a physical iPhone test.
