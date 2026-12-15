# Image Composer Pro

An iPhone-first, local image editor. Add images as layers, arrange them by touch or mouse, and export a PNG. The Meme Vault can pass an imported image into the editor. Use Project Backup to keep a portable copy of your images and edits.

No account, keys, paid services or server-side image processing. Deploy the repository root to a static HTTPS host such as GitHub Pages. The editor and vault shell work offline after the first successful cache installation.

See [the development checkpoint](DEVELOPMENT.md) for verified behavior and remaining work.

### Studio sticker library

Open **Stickers → Meme library** to browse 1,005 source-linked images. The index does not redistribute third-party assets.
The original source for each entry is linked; review the source for license or reuse terms.
Animated sources are inserted as a still when direct loading is supported. The 42 original illustrations are under
**Originals**. Caption text is an independent editable layer, not part of the art.
Existing projects and the separate Meme Vault keep their original local storage.

Use **Stickers → Meme library → Install offline pack** to load a compatible local pack from Files. Pack copies stay on that device and are not uploaded.


### Animate

Open **Animate** in the editor dock. Use the canvas as-is or add a local video
and set its in/out points (up to 60 seconds in an MP4; source file up to 1 GB).
Scrub to any point in the kept video and tap **Split at playhead**. Tap a
segment to select it, then **Delete segment** to ripple-close the gap.
**Undo cut** restores the previous timeline. The source file is never edited. Canvas
layers remain editable in the main workspace and appear over the clip.
Set a different motion for each layer or leave it still. Use Play or drag the
preview slider, then Make GIF or Make MP4 and Save file. GIF exports are silent, limited to 20 seconds including any reverse pass,
and can repeat, play once, or reverse back to the beginning. MP4 exports play
once; when supported by your browser they retain the clip's audio. Export codecs
are browser-dependent; an unsupported MP4 option does not block GIF.
The video and animation choices are session-only; a still-project save is
unchanged. All processing runs on your device. The GIF worker uses vendored
[gifenc 1.0.3](https://github.com/mattdesl/gifenc); see its license in `vendor/`.

If iPhone pauses opening a clip, use **Tap to open video**. **Try sample video** tests the local decoder without using a private clip.
