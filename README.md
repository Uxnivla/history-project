# The Assembly Line

An offline, photo-led website for a world history project about the twentieth-century assembly line.

The site is a single self-contained file: [`index.html`](index.html). Open it in a browser to explore it. The photographs, fonts, styles and scripts are embedded, so no server is required. The "View source" links open external archive records and need an internet connection.

## Repository contents

- `index.html` — the built, self-contained site (the file to open or share)
- `source/` — editable templates, chapter content, CSS, JavaScript, image derivatives and fonts
- `originals/` — the original archival image files

## Rebuild the site

From the repository root:

```bash
python3 source/build.py
```

The script reads from `source/` and regenerates `index.html`. Editable chapter content lives in `source/chapters/`.

## Credits and licenses

Photo credits and archive links are recorded in `source/photos.json` and shown in the site's Sources panel. Font license texts are included in `source/type/`.

## Publishing

`index.html` is at the repository root, so GitHub Pages can publish the site directly from the root of the `main` branch.
