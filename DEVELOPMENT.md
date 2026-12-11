# Image Composer Pro checkpoint

The app replaces the GitHub Pages README landing screen only if this branch is merged and Pages builds. No Pages configuration was changed. The original vault database (`meme-vault`, version 1) is untouched; the new editor uses its own database. The original two-layer composer is preserved under Classic, and its JSON project files can be imported into the newer composer.

## Working
- Local multi-layer editor, independent transforms, phone-size gesture surface, layer visibility/order/locking, undo/redo and transparent PNG.
- IndexedDB project persistence, original image blobs, project backups, and non-overwriting restore into a new project.
- Vault backup restore and Open in Composer. No bundled third-party memes.
- Relative, same-origin offline application shell. The public landing route currently serves the old GitHub Pages README.
- All runtime files are static with no keys, upload endpoint, or remote scripts.

## Checks
Run `python -m http.server 8765` from the repository directory and, with Playwright, Pillow and Chromium installed, run `CHROMIUM=/path/to/chromium python tests/browser_smoke.py`. Tests cover Chromium at phone width, a two-finger pinch/rotate, project reload/backup restore into a fresh context, vault restore/handoff and offline reload. These are not physical iPhone Safari tests.

## Next
1. Local smart cutout with a non-destructive mask and brush refinement; test on real photos before claiming reliable segmentation.
2. Captions, editable frame shapes and independent slots; verify all actual layouts rather than counting style variants.
3. Vault search/tags, thumbnails, licensed image packs and rights metadata.
4. Photo workshop, tools/illustration studios, timeline and formats.
5. Real-device testing on iPhone/iPad, memory and share tests, and release verification. Portable backup currently uses JSON, not ZIP.
