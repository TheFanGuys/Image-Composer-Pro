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
