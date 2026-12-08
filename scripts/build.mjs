#!/usr/bin/env node
// Builds every static SVG and README.md from profile.json.
// Hero: npm run build -- --portrait /path/to/transparent.png samples the photo into portrait.json
// (dot positions only, the photo itself stays out of the repo). Later builds reuse portrait.json.
// Set hero.mode to "graph" in profile.json for the animated knowledge graph instead.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { careerSvg } from "./lib/career.mjs";
import { cardSvg } from "./lib/cards.mjs";
import { graphSvg } from "./lib/graph.mjs";
import { kgLiveSvg } from "./lib/kglive.mjs";
import { HERO_PORTRAIT_BOX, heroSvg, samplePortrait } from "./lib/hero.mjs";
import { readme } from "./lib/readme.mjs";
import { themes } from "./lib/theme.mjs";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const assets = resolve(root, "assets");
const args = process.argv.slice(2);
const portraitPath = args.includes("--portrait") ? resolve(args[args.indexOf("--portrait") + 1]) : null;

const config = JSON.parse(await readFile(resolve(root, "profile.json"), "utf8"));
// Cards are rebuilt from scratch so removed projects leave no stale SVGs behind.
await rm(resolve(assets, "cards"), { recursive: true, force: true });
await mkdir(resolve(assets, "cards"), { recursive: true });

const write = (file, svg) => writeFile(resolve(assets, file), svg);
const cachePath = resolve(root, "portrait.json");
let portrait = null;
if (portraitPath) {
  const sampled = await samplePortrait(portraitPath, HERO_PORTRAIT_BOX);
  const r = (v, d) => Number(v.toFixed(d));
  portrait = { spacing: sampled.spacing, cells: sampled.cells.map((c) => ({ x: r(c.x, 1), y: r(c.y, 1), lum: r(c.lum, 3) })) };
  await writeFile(cachePath, JSON.stringify(portrait));
} else if (config.hero.mode !== "graph") {
  try {
    portrait = JSON.parse(await readFile(cachePath, "utf8"));
  } catch {
    portrait = null; // no cached portrait yet: fall back to the graph
  }
}

for (const t of Object.values(themes)) {
  await write(`hero-${t.name}.svg`, heroSvg(config, portrait, t));
  await write(`graph-${t.name}.svg`, graphSvg(config, t));
  await write(`career-${t.name}.svg`, careerSvg(config, t));
  await write(`kg-live-${t.name}.svg`, kgLiveSvg(config, t));
  for (const project of config.projects) await write(`cards/${project.id}-${t.name}.svg`, cardSvg(project, t));
}

await writeFile(resolve(root, "README.md"), readme(config));
console.log(`Built hero${portrait ? " (portrait)" : ""}, graph, career, kg-live, ${config.projects.length} cards (dark + light) and README.md.`);
