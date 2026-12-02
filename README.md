# Christmas Advent Calendar 2026

Static site (no build). Run locally: `python -m http.server 5173 --directory site`

- **People / photo folders:** `data/people.js`, photos go in `photos/<slug>/<day>.jpg` (day 1-24).
- **Messages:** `data/messages.js`. Placeholder pool is shuffled per person (seeded by slug).
  Add real ones under `OVERRIDES`. Mai Nguyen uses the Figma workshop version.
- **Date lock:** door N opens only on 2026-12-N in the viewer's chosen timezone; anything else shows a 404 view.
  Preview any day on localhost with `?date=2026-12-05`.
- **Font:** drop `PPEditorialNew-Regular.woff2/.otf` into `fonts/` (otherwise Playfair Display is used).
