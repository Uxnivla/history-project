# The Assembly Line

A photo-led world history project website about the twentieth-century assembly line, with archival photographs and a three-part feature on Henry Ford, the Model T and the Five-Dollar Day.

**Live site:** <https://uxnivla.github.io/history-project/>

The hosted page is [`index.html`](index.html), which loads its images and fonts from `source/`. The separate [`offline/assembly-line-offline.html`](offline/assembly-line-offline.html) is a single self-contained file for sharing without a server. Its "View source" links open external archive records and need an internet connection.

Use **Chapters → Henry Ford** or open the live site's `#henry-ford` section to read the feature between Chapters 02 and 03.

## Repository contents

- `index.html` — the hosted entry page, built from `source/` with external image and font assets
- `offline/assembly-line-offline.html` — the self-contained copy with all images and fonts embedded (about 7.5 MB)
- `source/` — editable templates, chapter content, CSS, JavaScript, image derivatives and fonts
- `originals/` — the original archival image files

## Rebuild the site

From the repository root:

```bash
python3 source/build.py            # rebuild index.html for the hosted site
python3 source/build.py --offline  # rebuild offline/assembly-line-offline.html
```

The script reads from `source/` and regenerates the respective page. Editable chapter content lives in `source/chapters/`; the Ford text is in `source/henry-ford.html` and its layout in `source/profile.css`.

## Credits and licenses

Photo credits and archive links are recorded in `source/photos.json` and shown in the site's Sources panel. Font license texts are included in `source/type/`.

## Publishing

GitHub Pages publishes `index.html` from the root of the `main` branch at <https://uxnivla.github.io/history-project/>. Pushing to `main` triggers a new build.

GitHub's file viewer does not preview files larger than 1 MB. The hosted `index.html` is small enough to browse; use the live site for the rendered page, not GitHub's code view.
