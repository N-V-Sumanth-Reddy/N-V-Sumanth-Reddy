# Setting up this profile

Everything on the profile comes from `profile.json`. `README.md` and every SVG in `assets/` are generated, so edit the JSON and rebuild rather than editing those files.

## 1. Account fields

`profile.json` → `profile` already has your name, GitHub username (`N-V-Sumanth-Reddy`), email and links from your resume. If your GitHub username changes, update `username` and rebuild: it appears in the hero and the model card.

## 2. Build

```bash
npm ci
npm run build    # writes README.md and assets/
npm run check    # every SVG renders, every README reference exists
```

Node 20 or newer.

## 3. Publish

1. Create a **public** repository named exactly like your username (`N-V-Sumanth-Reddy/N-V-Sumanth-Reddy`). GitHub shows its README on your profile.
2. Push this folder, including `assets/` and `.github/`. The included workflow only re-runs `npm run check` on each push; nothing else runs on a schedule.

## The hero: portrait or graph

The hero shows your photo as a halftone portrait. The photo is not in this repo: it was sampled once into `portrait.json`, which only holds dot positions and brightness, and every build reuses that file.

- **New photo:** cut yourself out onto a transparent background (PNG), then run `npm run build -- --portrait /path/to/photo.png`. That rewrites `portrait.json`. Keep the photo outside the repo; `.gitignore` already skips `input/` and `*.source.png`.
- **Animated knowledge graph instead:** set `hero.mode` to `"graph"` in `profile.json` and rebuild. Set it back to `"portrait"` to return.

## Editing content

- `hero.output`: the lines the terminal streams; `highlights`: the four stat tiles.
- `graph.hubs`: the knowledge-graph section (keep work names short so pills don't touch).
- `projects`: the cards; `metric` is the text in the ring, and adding `gauge` (0–100) turns the dashed ring into a filled gauge.
- `research.threads`, `career`, `hackathons.log`, `requirements`: their sections.
- `kgLive`: the knowledge-graph animation near the bottom. `sources` are the three cards on the left, `triples` are the facts that fly into the graph (one batch per triple, in order), and `queries` are the two questions the agent answers; each query's `from` and `to` must be names from `domains`.
