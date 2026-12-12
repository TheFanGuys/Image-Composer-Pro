# Image Composer Pro checkpoint

The app replaces the GitHub Pages README landing screen only if this branch is merged and Pages builds. No Pages configuration was changed. The original vault database (`meme-vault`, version 1) is untouched; the new editor uses its own database. The original two-layer composer is preserved under Classic, and its JSON project files can be imported into the newer composer.

## Working
- Offline rough-loop subject cutout, Keep/Remove brushes, feather, and a separate editable mask. The experimental worker uses a seeded color graph cut; it is not OpenCV GrabCut. A synthetic pixel test verifies that background inside the drawn loop is removed rather than merely cropping to the lasso.
- Local multi-layer editor, independent transforms, phone-size gesture surface, layer visibility/order/locking, undo/redo and transparent PNG.
- IndexedDB project persistence, original image blobs, project backups, and non-overwriting restore into a new project.
- Vault backup restore and Open in Composer. No bundled third-party memes.
- Relative, same-origin offline application shell. The public landing route currently serves the old GitHub Pages README.
- All runtime files are static with no keys, upload endpoint, or remote scripts.

## Checks
Run `python -m http.server 8765` from the repository directory and, with Playwright, Pillow and Chromium installed, run `CHROMIUM=/path/to/chromium python tests/browser_smoke.py`. Tests cover Chromium at phone width, a two-finger pinch/rotate, project reload/backup restore into a fresh context, vault restore/handoff and offline reload. These are not physical iPhone Safari tests.
Run `CHROMIUM=/path/to/chromium python tests/cutout_smoke.py` under the same server to test offline segmentation, restore and transparent export.

## Next
1. Test smart cutout against real photos and low-contrast subjects; verify and integrate a reproducible OpenCV GrabCut build. Magnetic Lasso and Magic Wand are pending.
2. Captions, editable frame shapes and independent slots; verify all actual layouts rather than counting style variants.
3. Vault search/tags, thumbnails, licensed image packs and rights metadata.
4. Photo workshop, tools/illustration studios, timeline and formats.
5. Real-device testing on iPhone/iPad, memory and share tests, and release verification. Portable backup currently uses JSON, not ZIP.

Editable shape layers: 12 shapes, solid/outline/gradient styles, independently chosen colors, outline width and gradient direction. Shapes share layer transforms and persist without image assets.

## Autosave and My creations
The active composition autosaves locally with editable layers, original image references and a small gallery thumbnail. Projects → My creations finds saved work by name and can show older results. Older projects are compatible; a preview is generated the next time each is saved. Save now and portable backup remain available. The browser cannot silently write to the iPhone Photos library: use Export PNG for a standalone file. Browser storage is device-specific and may be cleared; back up important projects.

Run `CHROMIUM=/path/to/chromium python tests/autosave_smoke.py` with the same local test server. Covers two offline creations, closing/reopening without manually saving, search, thumbnails and the page-hide flush path.

### Save Image and Gallery
Save Image stores the editable project and its latest full-resolution PNG in one local transaction. Untitled creations get a stable, device-local number. New Project saves the previous working state before clearing the editor. Gallery cards reopen editable designs; a PNG is not used as a replacement for layers or masks. File sharing uses the native share menu when supported, with an explicit retry/download route if it cannot open. Verified the browser file-share call with a test double; the iPhone Photos destination still needs a physical-device check.
