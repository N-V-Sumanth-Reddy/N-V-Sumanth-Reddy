import sharp from "sharp";
import { MONO, SANS, esc, frame, gaussian, n, rng } from "./theme.mjs";

const W = 1200;
const H = 560;
const CYCLE = 18; // seconds; left panel and terminal loop together
const PANEL = { x: 24, y: 24, w: 470, h: 512 };

// Where raw material sits before it becomes a graph (panel coordinates).
const SOURCES = [
  { x: 110, y: 130, cls: "c0" },
  { x: 350, y: 150, cls: "c1" },
  { x: 230, y: 400, cls: "c2" }
];

const pct = (seconds) => ((seconds / CYCLE) * 100).toFixed(2);

// ---------------------------------------------------------------------------
// Optional portrait mode: npm run build -- --portrait /path/to/transparent.png
// ---------------------------------------------------------------------------

// Sample the transparent portrait on a hex grid. Each cell keeps its luminance (0..1).
export async function samplePortrait(source, { width, height, spacing }) {
  const trimmed = await sharp(source).ensureAlpha().trim({ threshold: 10 }).toBuffer({ resolveWithObject: true });
  const aspect = trimmed.info.width / trimmed.info.height;
  const drawW = Math.min(width, height * aspect);
  const drawH = drawW / aspect;
  const rowStep = spacing * 0.866;
  const cols = Math.floor(drawW / spacing);
  const rows = Math.floor(drawH / rowStep);
  const { data } = await sharp(trimmed.data)
    .resize(cols, rows, { fit: "fill", kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cells = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const i = (row * cols + col) * 4;
      const alpha = data[i + 3] / 255;
      if (alpha < 0.5) continue;
      const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      cells.push({
        x: col * spacing + (row % 2 ? spacing / 2 : 0) + (width - drawW) / 2,
        y: row * rowStep + (height - drawH),
        lum
      });
    }
  }
  const sorted = cells.map((c) => c.lum).sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.03)];
  const hi = sorted[Math.floor(sorted.length * 0.97)];
  for (const cell of cells) cell.lum = Math.min(1, Math.max(0, (cell.lum - lo) / (hi - lo))) ** 0.8;

  return { cells, spacing };
}

function portraitPanel(config, portrait, t) {
  const random = rng(7);
  const ox = 20;
  const oy = 44;
  const labels = config.hero.clusters;
  const { spacing } = portrait;
  const maxR = spacing * 0.52;

  const dots = portrait.cells.map((cell) => {
    const ink = t.name === "dark" ? cell.lum ** 0.75 : 1 - cell.lum;
    const r = Math.max(0.55, ink * maxR);
    const src = SOURCES[Math.floor(random() * SOURCES.length)];
    const sx = Math.min(450, Math.max(20, src.x + gaussian(random) * 34));
    const sy = Math.min(500, Math.max(64, src.y + gaussian(random) * 26));
    const dx = sx - ox - cell.x;
    const dy = sy - oy - cell.y;
    const delay = (random() * 0.9).toFixed(2);
    const tone = ink > (t.name === "dark" ? 0.965 : 0.72) ? " hi" : "";
    return `<circle class="p ${src.cls}${tone}" cx="${n(cell.x)}" cy="${n(cell.y)}" r="${n(r)}" style="--dx:${n(dx)}px;--dy:${n(dy)}px;--k:${t.accent};animation-delay:${delay}s"/>`;
  });

  return {
    header: `node2vec.embed(<tspan fill="${t.accent}">"${esc(config.profile.username)}"</tspan>)`,
    count: `n=${portrait.cells.length} · dims=2`,
    labels: sourceLabels(labels, 76),
    body: `<g transform="translate(${ox} ${oy})">${dots.join("")}</g>`,
    desc: "Points start as three clusters and converge into a halftone portrait"
  };
}

// ---------------------------------------------------------------------------
// Default mode: a knowledge graph assembles itself, then answers multi-hop queries.
// ---------------------------------------------------------------------------

function buildGraph(domains) {
  const random = rng(11);
  const cx = 235;
  const cy = 292;
  const nodes = [];
  const edges = [];
  const hubs = [];
  const key = new Set();
  const addEdge = (a, b, kind) => {
    const k = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (a === b || key.has(k)) return;
    key.add(k);
    edges.push({ a, b, kind });
  };

  domains.forEach((label, d) => {
    const angle = -Math.PI / 2 + (d / domains.length) * Math.PI * 2;
    const hx = cx + Math.cos(angle) * 148;
    const hy = cy + Math.sin(angle) * 168;
    const hub = nodes.length;
    hubs.push(hub);
    nodes.push({ x: hx, y: hy, r: 6.5, hub: true, d, label, angle });
    const leaves = [];
    for (let i = 0; i < 6; i += 1) {
      const a = angle + (i / 6) * Math.PI * 2 + random() * 0.6;
      const dist = 30 + random() * 26;
      leaves.push(nodes.length);
      nodes.push({ x: hx + Math.cos(a) * dist, y: hy + Math.sin(a) * dist, r: 2.4 + random() * 1.8, hub: false, d });
    }
    for (const leaf of leaves) addEdge(hub, leaf, "local");
    // A couple of facts that link to each other inside the domain.
    addEdge(leaves[0], leaves[2], "local");
    addEdge(leaves[3], leaves[5], "local");
  });

  // Relax overlaps so nothing sits on top of anything else.
  for (let iter = 0; iter < 220; iter += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const min = a.r + b.r + (a.d === b.d ? 13 : 22);
        if (dist < min) {
          const push = (min - dist) / 2;
          const ux = dx / dist;
          const uy = dy / dist;
          if (!a.hub) { a.x -= ux * push; a.y -= uy * push; }
          if (!b.hub) { b.x += ux * push; b.y += uy * push; }
        }
      }
    }
    for (const node of nodes) {
      node.x = Math.min(446, Math.max(24, node.x));
      node.y = Math.min(492, Math.max(62, node.y));
    }
  }

  // Cross-domain structure: a ring, a few long chords, and leaf-to-leaf bridges.
  hubs.forEach((h, i) => addEdge(h, hubs[(i + 1) % hubs.length], "bridge"));
  addEdge(hubs[0], hubs[3], "bridge");
  addEdge(hubs[1], hubs[5], "bridge");
  addEdge(hubs[2], hubs[6], "bridge");
  const leavesOf = (d) => nodes.map((node, i) => ({ node, i })).filter((x) => !x.node.hub && x.node.d === d);
  for (let d = 0; d < domains.length; d += 2) {
    const next = (d + 1) % domains.length;
    let best = null;
    for (const a of leavesOf(d)) {
      for (const b of leavesOf(next)) {
        const dist = Math.hypot(a.node.x - b.node.x, a.node.y - b.node.y);
        if (!best || dist < best.dist) best = { a: a.i, b: b.i, dist };
      }
    }
    if (best) addEdge(best.a, best.b, "local");
  }

  return { nodes, edges, hubs, cx, cy };
}

// Multi-hop path: leaf in one domain → its hub → hub(s) → leaf in a far domain.
function queryPath(graph, from, via, to) {
  const { nodes, hubs, cx, cy } = graph;
  const outer = (d) => {
    let best = null;
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (node.hub || node.d !== d) continue;
      const dist = Math.hypot(node.x - cx, node.y - cy);
      if (!best || dist > best.dist) best = { i, dist };
    }
    return best.i;
  };
  return [outer(from), hubs[from], ...via.map((d) => hubs[d]), hubs[to], outer(to)];
}

// Place a short mono label near (x, y), trying directions around `prefer`, avoiding nodes and other labels.
function placeLabel(text, x, y, prefer, obstacles, taken, size = 11, dists = [44, 54, 64, 36, 74]) {
  const w = text.length * size * 0.6;
  const h = size + 3;
  const offsets = [0, 25, -25, 50, -50, 75, -75, 105, -105, 140, -140, 180];
  let best = null;
  for (const dist of dists) {
    for (const off of offsets) {
      const a = prefer + (off * Math.PI) / 180;
      const cxl = x + Math.cos(a) * dist;
      const cyl = y + Math.sin(a) * dist;
      const rect = { x0: cxl - w / 2, x1: cxl + w / 2, y0: cyl - h / 2, y1: cyl + h / 2 };
      if (rect.x0 < 8 || rect.x1 > 462 || rect.y0 < 40 || rect.y1 > 506) continue;
      let hits = 0;
      for (const o of obstacles) {
        const nx = Math.max(rect.x0, Math.min(o.x, rect.x1));
        const ny = Math.max(rect.y0, Math.min(o.y, rect.y1));
        if (Math.hypot(o.x - nx, o.y - ny) < o.r + 3) hits += 1;
      }
      for (const r of taken) if (rect.x0 < r.x1 + 4 && rect.x1 > r.x0 - 4 && rect.y0 < r.y1 + 3 && rect.y1 > r.y0 - 3) hits += 3;
      const score = hits * 1000 + Math.abs(off) * 2 + dist;
      if (!best || score < best.score) best = { score, rect, x: cxl, y: cyl + size * 0.36 };
    }
  }
  taken.push(best.rect);
  return best;
}

function graphPanel(config, t) {
  const domains = config.hero.domains;
  const graph = buildGraph(domains);
  const { nodes, edges } = graph;
  const random = rng(3);

  // Each node starts in one of the raw-source clusters, then moves to its place in the graph.
  const nodeSvg = nodes
    .map((node, i) => {
      const src = SOURCES[i % SOURCES.length];
      const dx = Math.min(450, Math.max(20, src.x + gaussian(random) * 38)) - node.x;
      const dy = Math.min(500, Math.max(64, src.y + gaussian(random) * 28)) - node.y;
      const delay = (random() * 0.8).toFixed(2);
      const k = node.hub ? t.violet : t.accent;
      const stroke = node.hub ? ` stroke="${t.bg}" stroke-width="2"` : "";
      return `<circle class="p ${src.cls}" cx="${n(node.x)}" cy="${n(node.y)}" r="${n(node.r)}"${stroke} style="--dx:${n(dx)}px;--dy:${n(dy)}px;--k:${k};animation-delay:${delay}s"/>`;
    })
    .join("");

  const edgeSvg = edges
    .map((e) => {
      const a = nodes[e.a];
      const b = nodes[e.b];
      const bridge = e.kind === "bridge";
      return `<line class="e" x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" stroke="${bridge ? t.violet : t.accent}" stroke-width="${bridge ? 1.3 : 0.9}" style="--o:${bridge ? 0.5 : 0.3}"/>`;
    })
    .join("");

  // Two queries per loop, timed to land while the terminal is streaming.
  const queries = [
    { path: queryPath(graph, 0, [], 3), start: 5.0, label: "q1" },
    { path: queryPath(graph, 5, [], 1), start: 9.6, label: "q2" }
  ];
  const hop = 0.55;
  const qSvg = [];
  const taken = [];
  const tagObstacles = nodes.map((node) => ({ x: node.x, y: node.y, r: node.r + 2 }));
  const qStyle = [];
  queries.forEach((q, qi) => {
    const pts = q.path.map((i) => nodes[i]);
    let len = 0;
    for (let i = 1; i < pts.length; i += 1) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    const d = `M ${pts.map((p) => `${n(p.x)} ${n(p.y)}`).join(" L ")}`;
    const dur = hop * (pts.length - 1);
    const end = q.start + dur;
    const hold = end + 1.6;
    const L = Math.ceil(len);

    qStyle.push(`.q${qi} { stroke-dasharray: ${L}; animation: q${qi} ${CYCLE}s linear infinite both; }
@keyframes q${qi} { 0%, ${pct(q.start)}% { stroke-dashoffset: ${L}; opacity: 0; } ${pct(q.start + 0.01)}% { opacity: 1; stroke-dashoffset: ${L}; } ${pct(end)}% { stroke-dashoffset: 0; opacity: 1; } ${pct(hold)}% { stroke-dashoffset: 0; opacity: 1; } ${pct(hold + 0.5)}%, 100% { stroke-dashoffset: 0; opacity: 0; } }`);
    qSvg.push(`<path class="q${qi}" d="${d}" fill="none" stroke="${t.amber}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);

    // Pulse that walks the path.
    const ks = (q.start / CYCLE).toFixed(4);
    const ke = (end / CYCLE).toFixed(4);
    const kh = (hold / CYCLE).toFixed(4);
    qSvg.push(`<circle r="4.2" fill="${t.amber}" opacity="0"><animateMotion path="${d}" dur="${CYCLE}s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;${ks};${ke};1" calcMode="linear"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${ks};${(+ks + 0.002).toFixed(4)};${ke};${(+ke + 0.03).toFixed(4)};1" dur="${CYCLE}s" repeatCount="indefinite"/></circle>`);

    // Every node on the path lights up as the pulse reaches it.
    pts.forEach((p, i) => {
      const at = q.start + hop * i;
      const k1 = (at / CYCLE).toFixed(4);
      const k2 = (Math.min(hold, CYCLE - 0.3) / CYCLE).toFixed(4);
      qSvg.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(p.r + 4.5)}" fill="none" stroke="${t.amber}" stroke-width="1.6" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${k1};${(+k1 + 0.004).toFixed(4)};${k2};${(+k2 + 0.025).toFixed(4)};1" dur="${CYCLE}s" repeatCount="indefinite"/></circle>`);
    });

    // Query and answer tags.
    const first = pts[0];
    const last = pts[pts.length - 1];
    const tag = (node, text, color, at) => {
      const out = Math.atan2(node.y - graph.cy, node.x - graph.cx);
      const spot = placeLabel(text, node.x, node.y, out, tagObstacles, taken, 10.5, [18, 24, 30, 38]);
      const k1 = (at / CYCLE).toFixed(4);
      const k2 = (hold / CYCLE).toFixed(4);
      return `<text x="${n(spot.x)}" y="${n(spot.y)}" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${color}" opacity="0">${esc(text)}<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;${k1};${(+k1 + 0.006).toFixed(4)};${k2};${(+k2 + 0.025).toFixed(4)};1" dur="${CYCLE}s" repeatCount="indefinite"/></text>`;
    };
    qSvg.push(tag(first, q.label, t.amber, q.start));
    qSvg.push(tag(last, `✓ ${pts.length - 1} hops`, t.green, end));
  });

  // Domain names go wherever they fit best around their hub, after the query tags have claimed space.
  const obstacles = nodes.map((node) => ({ x: node.x, y: node.y, r: node.r + 2 }));
  const domainLabels = nodes
    .filter((node) => node.hub)
    .map((node) => {
      const spot = placeLabel(node.label, node.x, node.y, node.angle, obstacles, taken);
      return `<text class="dl" x="${n(spot.x)}" y="${n(spot.y)}" text-anchor="middle">${esc(node.label)}</text>`;
    })
    .join("");

  return {
    header: `kg.build(sources=[<tspan fill="${t.accent}">${config.hero.clusters.map((c) => `"${esc(c)}"`).join(", ")}</tspan>])`,
    count: `n=${nodes.length} · e=${edges.length}`,
    labels: sourceLabels(config.hero.clusters),
    body: `<g class="edges">${edgeSvg}</g>${nodeSvg}${domainLabels}${qSvg.join("")}`,
    style: qStyle.join("\n"),
    desc: `Raw papers, manuals and sensor data converge into a knowledge graph across ${domains.join(", ")}, then multi-hop queries traverse it`
  };
}

function sourceLabels(labels, lift = 56) {
  return SOURCES.map(
    (s, i) => `<text class="cl" x="${s.x}" y="${s.y - lift}" text-anchor="middle" style="animation-delay:${(i * 0.1).toFixed(1)}s">● ${esc(labels[i] ?? "")}</text>`
  ).join("");
}

// ---------------------------------------------------------------------------

function terminal(config, t) {
  const x = 530;
  const y = 190;
  const w = 646;
  const lines = config.hero.output;
  const lineH = 25;
  const start = 3.2;
  const per = 1.2;

  const clips = [];
  const rows = [];
  const prompt = config.hero.prompt;

  const reveal = (id, rx, ry, rw, begin, dur) => {
    const k1 = (begin / CYCLE).toFixed(4);
    const k2 = ((begin + dur) / CYCLE).toFixed(4);
    clips.push(`<clipPath id="${id}"><rect x="${rx}" y="${ry}" height="${lineH}" width="0"><animate attributeName="width" values="0;0;${rw};${rw};0" keyTimes="0;${k1};${k2};0.95;1" dur="${CYCLE}s" repeatCount="indefinite"/></rect></clipPath>`);
  };

  reveal("tp", x + 20, y + 40, w - 40, 2.0, 1.0);
  rows.push(`<g clip-path="url(#tp)"><text x="${x + 22}" y="${y + 58}" class="mono" font-size="14.5"><tspan fill="${t.green}">&gt;&gt;&gt;</tspan><tspan fill="${t.text}"> ${esc(prompt)}</tspan></text></g>`);

  lines.forEach((line, i) => {
    const ly = y + 90 + i * lineH;
    reveal(`tl${i}`, x + 20, ly - 19, w - 40, start + i * per, 0.9);
    const metric = line.metric ? `<tspan fill="${t.amber}">  [${esc(line.metric)}]</tspan>` : "";
    rows.push(`<g clip-path="url(#tl${i})"><text x="${x + 22}" y="${ly}" class="mono" font-size="14.5"><tspan fill="${t.accent}">→ </tspan><tspan fill="${t.text}">${esc(line.text)}</tspan>${metric}</text></g>`);
  });

  const doneY = y + 90 + lines.length * lineH + 6;
  const doneAt = start + lines.length * per + 0.3;
  reveal("td", x + 20, doneY - 19, w - 40, doneAt, 0.6);
  rows.push(`<g clip-path="url(#td)"><text x="${x + 22}" y="${doneY}" class="mono" font-size="13" fill="${t.muted}"><tspan fill="${t.green}">✓ done</tspan>  ${esc(config.hero.done ?? "")}</text></g>`);

  const cursorAt = ((doneAt + 0.6) / CYCLE).toFixed(4);
  const cursor = `<rect x="${x + 22}" y="${doneY + 10}" width="9" height="16" fill="${t.accent}" opacity="0"><animate attributeName="opacity" values="0;0;1;0;1;0;1;0;1;0" keyTimes="0;${cursorAt};${(+cursorAt + 0.06).toFixed(4)};${(+cursorAt + 0.12).toFixed(4)};${(+cursorAt + 0.18).toFixed(4)};${(+cursorAt + 0.24).toFixed(4)};${(+cursorAt + 0.3).toFixed(4)};${(+cursorAt + 0.36).toFixed(4)};0.94;1" dur="${CYCLE}s" repeatCount="indefinite"/></rect>`;

  const height = doneY + 40 - y;
  const box = `<rect x="${x}" y="${y}" width="${w}" height="${height}" rx="12" fill="${t.surface}" stroke="${t.border}"/>
<path d="M ${x} ${y + 30} H ${x + w}" stroke="${t.border}"/>
<circle cx="${x + 18}" cy="${y + 15}" r="4.5" fill="#ef4444"/><circle cx="${x + 34}" cy="${y + 15}" r="4.5" fill="#f59e0b"/><circle cx="${x + 50}" cy="${y + 15}" r="4.5" fill="#22c55e"/>
<text x="${x + w / 2}" y="${y + 19.5}" text-anchor="middle" class="mono" font-size="11.5" fill="${t.muted}">${esc(config.hero.file ?? "agent.py")} — ${esc(config.profile.username.toLowerCase())}@github</text>
<text x="${x + w - 16}" y="${y + 19.5}" text-anchor="end" class="mono" font-size="10.5" fill="${t.faint}">${esc(config.hero.params ?? "")}</text>`;

  return { clips: clips.join(""), body: `${box}${rows.join("")}${cursor}`, bottom: y + height };
}

function stats(config, t, top) {
  const items = config.highlights;
  const gap = 12;
  const x0 = 530;
  const w = (646 - gap * (items.length - 1)) / items.length;
  return items
    .map((item, i) => {
      const x = x0 + i * (w + gap);
      const begin = (1.2 + i * 0.15).toFixed(2);
      return `<g class="stat" style="animation-delay:${begin}s"><rect x="${n(x)}" y="${top}" width="${n(w)}" height="64" rx="10" fill="${t.surface2}" stroke="${t.border}"/>
<text x="${n(x + 14)}" y="${top + 30}" font-family="${SANS}" font-size="22" font-weight="700" fill="${t.accent}">${esc(item.value)}</text>
<text x="${n(x + 14)}" y="${top + 50}" font-family="${SANS}" font-size="11.5" fill="${t.muted}">${esc(item.label)}</text></g>`;
    })
    .join("");
}

export function heroSvg(config, portrait, t) {
  const term = terminal(config, t);
  const p = config.profile;
  const panel = portrait ? portraitPanel(config, portrait, t) : graphPanel(config, t);

  // Start/converge/release keyframes shared by both modes.
  const gatherEnd = 17;
  const style = `
.mono { font-family: ${MONO}; }
.p { fill: var(--c); animation: gather ${CYCLE}s cubic-bezier(.6,0,.2,1) infinite both; }
.c0 { --c: ${t.violet}; } .c1 { --c: ${t.accent}; } .c2 { --c: ${t.green}; }
@keyframes gather {
  0%, 5% { transform: translate(var(--dx), var(--dy)); fill: var(--c); opacity: .75; }
  ${gatherEnd}%, 91% { transform: translate(0, 0); fill: var(--k); opacity: 1; }
  97%, 100% { transform: translate(var(--dx), var(--dy)); fill: var(--c); opacity: .75; }
}
.p.hi { animation-name: gather-hi; }
@keyframes gather-hi {
  0%, 5% { transform: translate(var(--dx), var(--dy)); fill: var(--c); opacity: .75; }
  ${gatherEnd}%, 91% { transform: translate(0, 0); fill: ${t.text}; opacity: 1; }
  97%, 100% { transform: translate(var(--dx), var(--dy)); fill: var(--c); opacity: .75; }
}
.e { opacity: var(--o); animation: edge ${CYCLE}s ease infinite both; }
@keyframes edge { 0%, 17% { opacity: 0; } 24%, 88% { opacity: var(--o); } 93%, 100% { opacity: 0; } }
.dl { font-family: ${MONO}; font-size: 11px; fill: ${t.muted}; animation: dl ${CYCLE}s ease infinite both; }
@keyframes dl { 0%, 19% { opacity: 0; } 25%, 88% { opacity: 1; } 93%, 100% { opacity: 0; } }
.cl { font-family: ${MONO}; font-size: 12px; fill: ${t.muted}; opacity: 0; animation: cl ${CYCLE}s ease infinite both; }
@keyframes cl { 0%, 6% { opacity: 1; } 12%, 93% { opacity: 0; } 98%, 100% { opacity: 1; } }
${panel.style ?? ""}
.stat { animation: rise .7s ease-out both; }
@keyframes rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }`;

  const defs = `<pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 H 0 V 28" fill="none" stroke="${t.accent}" stroke-opacity="0.06"/></pattern>
<radialGradient id="halo" cx="0.5" cy="0.55" r="0.6"><stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow * 0.45}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>
<clipPath id="panel"><rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="14"/></clipPath>
${term.clips}`;

  const body = `<rect width="${W}" height="${H}" rx="18" fill="${t.bg}"/>
<rect width="${W}" height="${H}" rx="18" fill="url(#grid)"/>
<rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="14" fill="${t.surface}" fill-opacity="0.6" stroke="${t.border}"/>
<rect x="${PANEL.x}" y="${PANEL.y}" width="${PANEL.w}" height="${PANEL.h}" rx="14" fill="url(#halo)"/>
<text x="${PANEL.x + 18}" y="${PANEL.y + 26}" class="mono" font-size="11.5" fill="${t.muted}">${panel.header}</text>
<text x="${PANEL.x + PANEL.w - 18}" y="${PANEL.y + 26}" text-anchor="end" class="mono" font-size="11" fill="${t.faint}">${esc(panel.count)}</text>
<g clip-path="url(#panel)"><g transform="translate(${PANEL.x} ${PANEL.y})">${panel.body}${panel.labels}</g></g>
<text x="528" y="112" font-family="${SANS}" font-size="46" font-weight="700" fill="${t.text}" letter-spacing="-0.5">${esc(p.name)}</text>
<text x="530" y="146" font-family="${SANS}" font-size="21" font-weight="600" fill="${t.accent}">${esc(p.headline)}</text>
<text x="530" y="174" font-family="${SANS}" font-size="14.5" fill="${t.muted}">${esc(p.tagline)}</text>
${term.body}
${stats(config, t, term.bottom + 14)}
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="17" fill="none" stroke="${t.border}"/>`;

  return frame({
    width: W,
    height: H,
    title: `${p.name} — ${p.headline}`,
    desc: `${panel.desc}, while a terminal streams what ${p.short} builds.`,
    defs,
    style,
    body
  });
}

export const HERO_PORTRAIT_BOX = { width: PANEL.w - 40, height: PANEL.h - 52, spacing: 6.2 };
