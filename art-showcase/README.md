# Art gallery (`/art/`)

A standalone page at `lahav-herman.github.io/art/`. It is deliberately **not linked**
from the main site, and it doesn't link back - share the URL directly.

## Folder map

```
art/
├── index.html            # the page
├── art.css / art.js      # styles + search logic (self-contained, no main-site assets)
├── data/
│   ├── artworks.json     # list of artwork ids - the page loads exactly these
│   └── <id>.json         # one file per artwork: title, links, tags
└── images/<id>.jpg       # the artwork images
```

## Adding a piece

1. Pick the next id, e.g. `0004`.
2. Put the image at `images/0004.jpg` (any format; just match the path in the JSON).
3. Create `data/0004.json`:

   ```json
   {
     "id": "0004",
     "title": "Night Bloom",
     "image": "images/0004.jpg",
     "date": "2026-12-10",
     "description": "",
     "pinterest": "https://www.pinterest.com/pin/123456789/",
     "instagram": "https://www.instagram.com/p/AbCdEf/",
     "tags": {
       "color": ["purple", "black"],
       "style": ["line art"],
       "type": ["digital"]
     }
   }
   ```

4. Add `"0004"` to the list in `data/artworks.json`. Push - done.

## Descriptions from Pinterest

The page pulls each pin's description **live in the visitor's browser** from Pinterest's
public widget endpoint (the one Pinterest's own embed buttons use), so it works on
GitHub Pages with no build step. Edit the description on Pinterest and the site follows.

- The `pinterest` link must be a full pin URL containing `/pin/<number>` -
  short `pin.it/…` links can't be read. Open the short link and copy the full URL instead.
- `description` in the JSON is a fallback, used only if Pinterest doesn't answer
  (or the piece has no Pinterest link).
- If `image` is left empty, the pin's own image from Pinterest is used.
- The endpoint is public but not officially documented; if Pinterest ever changes it,
  the fallback descriptions keep the page working.

## Search

- Type a tag - a color, style or type - to see only pieces with that tag:
  `black` shows every piece tagged black. Tags autocomplete in the search box.
- Several words must all match: `black sketch` = tagged black **and** sketch.
- Words that aren't tags search titles and descriptions.
- Press `/` to jump to the search box. The search is kept in the URL (`?q=black`),
  so a search can be shared as a link.
- Tags are free text - any new value you put in `color`, `style` or `type` becomes searchable.

The three `0001`-`0003` entries are placeholders - delete them (JSON, image, and manifest
entry) once real pieces are in.
