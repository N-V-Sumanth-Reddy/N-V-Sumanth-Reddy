// A knowledge graph building itself: sources emit triples, the graph grows batch by batch,
// then an agent answers questions by walking multi-hop paths and citing what it used.
import { MONO, SANS, esc, frame, n, rng } from "./theme.mjs";

const W = 1200;
const H = 540;
const CYCLE = 20;
const G = { cx: 878, cy: 262, rx: 232, ry: 138, x0: 596, x1: 1166, y0: 104, y1: 424 };
const CARD = { x: 30, w: 240, h: 96, ys: [104, 216, 328] };
const EMIT0 = 0.9;
const EMIT_GAP = 1.05;
const FLIGHT = 1.3;
const HOP = 0.55;
const RESET = 18.6;

const pct = (s) => ((s / CYCLE) * 100).toFixed(2);
const kt = (s) => (Math.min(Math.max(s, 0), CYCLE) / CYCLE).toFixed(4);

// SMIL opacity/width track: `stops` is [[seconds, value], ...] in time order.
function track(attr, stops, extra = "") {
  const times = [0, ...stops.map(([s]) => s), CYCLE];
  const values = [stops[0][1], ...stops.map(([, v]) => v), stops[stops.length - 1][1]];
  return `<animate attributeName="${attr}" values="${values.join(";")}" keyTimes="${times.map(kt).join(";")}" dur="${CYCLE}s" repeatCount="indefinite"${extra}/>`;
}

const GATES = [
  { x: 352, label: "extract" },
  { x: 433, label: "resolve" },
  { x: 514, label: "merge" }
];

const bez = (a, b, c, d, u) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u ** 2 * c + u ** 3 * d;

// When does a token on this cubic path, eased by the .45 0 .25 1 spline, cross x = gx?
function crossTime(p, gx, emit) {
  const N = 300;
  const pts = [];
  let total = 0;
  for (let i = 0; i <= N; i += 1) {
    const u = i / N;
    const pt = { x: bez(p[0].x, p[1].x, p[2].x, p[3].x, u), y: bez(p[0].y, p[1].y, p[2].y, p[3].y, u) };
    if (i) total += Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y);
    pt.len = total;
    pts.push(pt);
  }
  const hit = pts.find((pt) => pt.x >= gx);
  if (!hit) return null;
  const f = hit.len / total; // fraction of path length = keyPoint progress
  // Invert the easing: find s where progress y(s) = f, then time fraction is x(s).
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (bez(0, 0, 1, 1, mid) < f) lo = mid; else hi = mid;
  }
  return emit + bez(0, 0.45, 0.25, 1, lo) * FLIGHT;
}

function layout(cfg) {
  const random = rng(29);
  const domains = cfg.domains;
  const batchOf = new Map(cfg.triples.map((tr, i) => [tr.domain, i + 1]));
  const nodes = [];
  const hubs = [];

  domains.forEach((label, d) => {
    const angle = -Math.PI / 2 + (d / domains.length) * Math.PI * 2;
    const hx = G.cx + Math.cos(angle) * G.rx;
    const hy = G.cy + Math.sin(angle) * G.ry;
    hubs.push(nodes.length);
    nodes.push({ x: hx, y: hy, r: 7, hub: true, d, label, angle, batch: 0 });
    for (let i = 0; i < 6; i += 1) {
      const a = angle + (i / 6) * Math.PI * 2 + random() * 0.5;
      const dist = 26 + random() * 22;
      nodes.push({
        x: hx + Math.cos(a) * dist,
        y: hy + Math.sin(a) * dist * 0.9,
        r: 2.6 + random() * 1.8,
        d,
        i,
        batch: i < 2 ? 0 : batchOf.get(label) ?? 0
      });
    }
  });

  for (let iter = 0; iter < 240; iter += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const min = a.r + b.r + (a.d === b.d ? 12 : 24);
        if (dist < min) {
          const push = (min - dist) / 2;
          if (!a.hub) { a.x -= (dx / dist) * push; a.y -= (dy / dist) * push; }
          if (!b.hub) { b.x += (dx / dist) * push; b.y += (dy / dist) * push; }
        }
      }
    }
    for (const node of nodes) {
      node.x = Math.min(G.x1 - 8, Math.max(G.x0 + 8, node.x));
      node.y = Math.min(G.y1 - 8, Math.max(G.y0 + 8, node.y));
    }
  }

  const edges = [];
  const seen = new Set();
  const add = (a, b, kind = "local") => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (a === b || seen.has(key)) return;
    seen.add(key);
    edges.push({ a, b, kind, batch: Math.max(nodes[a].batch, nodes[b].batch) });
  };
  const leaf = (d, i) => hubs[d] + 1 + i;
  domains.forEach((_, d) => {
    for (let i = 0; i < 6; i += 1) add(hubs[d], leaf(d, i));
    add(leaf(d, 0), leaf(d, 2));
    add(leaf(d, 3), leaf(d, 5));
  });
  hubs.forEach((h, d) => add(h, hubs[(d + 1) % hubs.length], "ring"));

  // Cross-domain links appear when the later of the two domains receives new triples:
  // that is the "merge" moment. Every query needs one, plus one for texture.
  const idx = (label) => domains.indexOf(label);
  const pairs = [...cfg.queries.map((q) => [idx(q.from), idx(q.to)]), [0, Math.floor(domains.length / 2)]];
  for (const [a, b] of pairs) {
    if (a < 0 || b < 0) throw new Error("kgLive.queries: unknown domain");
    const batch = Math.max(batchOf.get(domains[a]) ?? 0, batchOf.get(domains[b]) ?? 0);
    const key = hubs[a] < hubs[b] ? `${hubs[a]}-${hubs[b]}` : `${hubs[b]}-${hubs[a]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push({ a: hubs[a], b: hubs[b], kind: "merge", batch });
  }

  return { nodes, edges, hubs, leaf, idx, batchOf };
}

// Put a short mono label near a point without covering nodes or other labels.
function placeLabel(text, x, y, prefer, obstacles, taken, size, dists) {
  const w = text.length * size * 0.6;
  const h = size + 3;
  let best = null;
  for (const dist of dists) {
    for (const off of [0, 25, -25, 50, -50, 75, -75, 105, -105, 140, -140, 180]) {
      const a = prefer + (off * Math.PI) / 180;
      const cx = x + Math.cos(a) * dist;
      const cy = y + Math.sin(a) * dist;
      const rect = { x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 };
      if (rect.x0 < G.x0 - 4 || rect.x1 > G.x1 + 20 || rect.y0 < G.y0 - 12 || rect.y1 > G.y1 + 10) continue;
      let hits = 0;
      for (const o of obstacles) {
        const nx = Math.max(rect.x0, Math.min(o.x, rect.x1));
        const ny = Math.max(rect.y0, Math.min(o.y, rect.y1));
        if (Math.hypot(o.x - nx, o.y - ny) < o.r + 3) hits += 1;
      }
      for (const r of taken) if (rect.x0 < r.x1 + 4 && rect.x1 > r.x0 - 4 && rect.y0 < r.y1 + 3 && rect.y1 > r.y0 - 3) hits += 3;
      const score = hits * 1000 + Math.abs(off) * 2 + dist;
      if (!best || score < best.score) best = { score, rect, x: cx, y: cy + size * 0.36 };
    }
  }
  taken.push(best.rect);
  return best;
}

function sourceCard(src, i, emits, t) {
  const x = CARD.x;
  const y = CARD.ys[i];
  const { w, h } = CARD;
  const random = rng(50 + i);
  let inner = "";

  if (src.kind === "stream") {
    // A waveform that scrolls left forever: one period drawn several times, shifted by one period.
    const period = 96;
    const pts = [];
    for (let px = 0; px <= period * 4; px += 4) {
      const phase = (px % period) / period;
      const v = Math.sin(phase * Math.PI * 2) * 9 + Math.sin(phase * Math.PI * 6) * 4 + (phase > 0.62 && phase < 0.7 ? -10 : 0);
      pts.push(`${n(px)} ${n(v)}`);
    }
    inner = `<clipPath id="wave${i}"><rect x="${x + 14}" y="${y + 36}" width="${w - 28}" height="${h - 44}"/></clipPath>
<g clip-path="url(#wave${i})"><g transform="translate(${x + 14} ${y + 66})"><path d="M ${pts.join(" L ")}" fill="none" stroke="${t.accent}" stroke-width="1.6" stroke-linejoin="round"><animateTransform attributeName="transform" type="translate" from="0 0" to="${-period} 0" dur="2.4s" repeatCount="indefinite"/></path></g></g>
<path d="M ${x + 14} ${y + 66} H ${x + w - 14}" stroke="${t.border}" stroke-dasharray="2 4"/>`;
  } else {
    const lines = [];
    for (let k = 0; k < 5; k += 1) {
      const indent = src.kind === "manual" && k % 2 ? 14 : 0;
      const lw = (src.kind === "manual" ? 100 + random() * 60 : 110 + random() * 90) - indent;
      lines.push(`<rect x="${x + 14 + indent}" y="${y + 40 + k * 10}" width="${n(lw)}" height="4" rx="2" fill="${t.faint}" fill-opacity="0.55"/>`);
    }
    const mark = src.kind === "manual" ? `<text x="${x + w - 16}" y="${y + 60}" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${t.faint}">§4.2</text>` : "";
    const dur = src.kind === "manual" ? 3.6 : 3;
    // The chunker's window sliding down the page.
    inner = `${lines.join("")}${mark}<rect x="${x + 10}" y="${y + 36}" width="${w - 20}" height="13" rx="3" fill="${t.accent}" fill-opacity="0.14" stroke="${t.accent}" stroke-opacity="0.35"><animate attributeName="y" values="${y + 36};${y + 76};${y + 36}" dur="${dur}s" repeatCount="indefinite"/></rect>`;
  }

  const tag = src.kind === "stream"
    ? `<circle cx="${x + w - 50}" cy="${y + 18}" r="3.5" fill="${t.green}"><animate attributeName="opacity" values="1;.2;1" dur="1.4s" repeatCount="indefinite"/></circle><text x="${x + w - 14}" y="${y + 22}" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${t.faint}">live</text>`
    : `<text x="${x + w - 14}" y="${y + 22}" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${t.faint}">${esc(src.tag ?? "")}</text>`;

  // Border flashes every time this source emits a triple.
  const stops = [[0, 0]];
  for (const e of emits) stops.push([e - 0.01, 0], [e + 0.05, 1], [e + 0.7, 0]);
  const flash = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" stroke="${t.amber}" stroke-width="1.6" opacity="0">${track("opacity", stops.slice(1))}</rect>`;

  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${t.surface}" stroke="${t.border}"/>
<text x="${x + 14}" y="${y + 22}" font-family="${MONO}" font-size="12" fill="${t.text}">${esc(src.label)}</text>${tag}
${inner}${flash}`;
}

export function kgLiveSvg(config, t) {
  const cfg = config.kgLive;
  const g = layout(cfg);
  const { nodes, edges, hubs } = g;
  const batches = cfg.triples.length;
  const arrive = (b) => EMIT0 + (b - 1) * EMIT_GAP + FLIGHT; // batch b (1-based) lands
  const style = [];
  const body = [];

  // --- batches: nodes and edges that pop in when their triple lands ---
  for (let b = 1; b <= batches; b += 1) {
    const at = arrive(b);
    style.push(`.b${b} { transform-box: fill-box; transform-origin: center; animation: b${b} ${CYCLE}s ease infinite both; }
@keyframes b${b} { 0%, ${pct(at)}% { opacity: 0; transform: scale(.2); } ${pct(at + 0.3)}% { opacity: 1; transform: scale(1.45); } ${pct(at + 0.6)}%, ${pct(RESET)}% { opacity: 1; transform: scale(1); } ${pct(RESET + 0.7)}%, 100% { opacity: 0; transform: scale(.6); } }
.e${b} { animation: e${b} ${CYCLE}s ease infinite both; }
@keyframes e${b} { 0%, ${pct(at + 0.1)}% { opacity: 0; } ${pct(at + 0.6)}%, ${pct(RESET)}% { opacity: var(--o); } ${pct(RESET + 0.7)}%, 100% { opacity: 0; } }`);
  }

  const edgeSvg = edges
    .map((e) => {
      const a = nodes[e.a];
      const b = nodes[e.b];
      const merge = e.kind === "merge";
      const ring = e.kind === "ring";
      const o = merge ? 0.75 : ring ? 0.45 : 0.32;
      const cls = e.batch ? ` class="e${e.batch}"` : "";
      return `<line${cls} x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" stroke="${merge || ring ? t.violet : t.accent}" stroke-width="${merge ? 1.5 : ring ? 1.2 : 0.9}"${merge ? ' stroke-dasharray="5 4"' : ""} style="--o:${o};opacity:${o}"/>`;
    })
    .join("");

  const nodeSvg = nodes
    .map((node) => {
      const cls = node.batch ? ` class="b${node.batch}"` : "";
      const fill = node.hub ? t.violet : t.accent;
      const stroke = node.hub ? ` stroke="${t.bg}" stroke-width="2.5"` : "";
      return `<circle${cls} cx="${n(node.x)}" cy="${n(node.y)}" r="${n(node.r)}" fill="${fill}"${stroke}/>`;
    })
    .join("");

  // --- labels: query endpoints first (they matter most), then domain names ---
  const obstacles = nodes.map((node) => ({ x: node.x, y: node.y, r: node.r + 2 }));
  const taken = [];
  const outerLeaf = (d) => {
    let best = null;
    for (let i = 0; i < 6; i += 1) {
      const node = nodes[g.leaf(d, i)];
      const dist = Math.hypot(node.x - G.cx, node.y - G.cy);
      if (!best || dist > best.dist) best = { idx: g.leaf(d, i), dist };
    }
    return best.idx;
  };

  // --- queries: typed in the console, answered by walking the graph ---
  const consoleY = 446;
  const qStart = [9.3, 13.9];
  const qSvg = [];
  const consoleSvg = [];
  const clips = [];
  cfg.queries.slice(0, 2).forEach((q, qi) => {
    const from = g.idx(q.from);
    const to = g.idx(q.to);
    const path = [outerLeaf(from), hubs[from], hubs[to], outerLeaf(to)];
    const pts = path.map((i) => nodes[i]);
    const start = qStart[qi];
    const walk = start + 1.2;
    const end = walk + HOP * (pts.length - 1);
    const hold = qi === 0 ? 13.6 : RESET;

    let len = 0;
    for (let i = 1; i < pts.length; i += 1) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    const L = Math.ceil(len);
    const d = `M ${pts.map((p) => `${n(p.x)} ${n(p.y)}`).join(" L ")}`;
    style.push(`.q${qi} { stroke-dasharray: ${L}; animation: q${qi} ${CYCLE}s linear infinite both; }
@keyframes q${qi} { 0%, ${pct(walk)}% { stroke-dashoffset: ${L}; opacity: 0; } ${pct(walk + 0.02)}% { stroke-dashoffset: ${L}; opacity: 1; } ${pct(end)}%, ${pct(hold)}% { stroke-dashoffset: 0; opacity: 1; } ${pct(hold + 0.4)}%, 100% { stroke-dashoffset: 0; opacity: 0; } }`);
    qSvg.push(`<path class="q${qi}" d="${d}" fill="none" stroke="${t.amber}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
    qSvg.push(`<circle r="4.6" fill="${t.amber}" opacity="0"><animateMotion path="${d}" dur="${CYCLE}s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;${kt(walk)};${kt(end)};1" calcMode="linear"/>${track("opacity", [[walk - 0.01, 0], [walk + 0.02, 1], [end, 1], [end + 0.4, 0]])}</circle>`);
    pts.forEach((p, i) => {
      const at = walk + HOP * i;
      qSvg.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(p.r + 5)}" fill="none" stroke="${t.amber}" stroke-width="1.7" opacity="0">${track("opacity", [[at - 0.01, 0], [at + 0.05, 1], [hold, 1], [hold + 0.4, 0]])}</circle>`);
    });
    const tag = (node, text, color, at) => {
      const out = Math.atan2(node.y - G.cy, node.x - G.cx);
      const spot = placeLabel(text, node.x, node.y, out, obstacles, taken, 11, [20, 28, 36, 46]);
      return `<text x="${n(spot.x)}" y="${n(spot.y)}" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${color}" opacity="0">${esc(text)}${track("opacity", [[at - 0.01, 0], [at + 0.1, 1], [hold, 1], [hold + 0.4, 0]])}</text>`;
    };
    qSvg.push(tag(pts[0], q.start, t.amber, walk));
    qSvg.push(tag(pts[pts.length - 1], q.end, t.green, end));

    // Console: the question types out, the answer appears once the path completes.
    const qx = CARD.x + 20;
    const askW = 1100;
    clips.push(`<clipPath id="ask${qi}"><rect x="${qx}" y="${consoleY + 12}" height="22" width="0">${track("width", [[start, 0], [start + 1.0, askW], [hold, askW], [hold + 0.02, 0]])}</rect></clipPath>`);
    clips.push(`<clipPath id="ans${qi}"><rect x="${qx}" y="${consoleY + 40}" height="22" width="0">${track("width", [[end + 0.1, 0], [end + 0.6, askW], [hold, askW], [hold + 0.02, 0]])}</rect></clipPath>`);
    consoleSvg.push(`<g clip-path="url(#ask${qi})"><text x="${qx}" y="${consoleY + 28}" font-family="${MONO}" font-size="13.5"><tspan fill="${t.green}">agent&gt;</tspan><tspan fill="${t.text}"> ask(&quot;${esc(q.ask)}&quot;)</tspan></text></g>`);
    consoleSvg.push(`<g clip-path="url(#ans${qi})"><text x="${qx}" y="${consoleY + 56}" font-family="${MONO}" font-size="12.5" fill="${t.muted}"><tspan fill="${t.green}">✓</tspan> ${esc(q.answer)}</text></g>`);
  });

  const domainLabels = nodes
    .filter((node) => node.hub)
    .map((node) => {
      const spot = placeLabel(node.label, node.x, node.y, node.angle, obstacles, taken, 11, [40, 50, 60, 34, 70]);
      return `<text x="${n(spot.x)}" y="${n(spot.y)}" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${t.muted}">${esc(node.label)}</text>`;
    })
    .join("");

  // --- triples in flight from a source card to the domain they extend ---
  const srcIndex = new Map(cfg.sources.map((s, i) => [s.id, i]));
  const emitsBySource = cfg.sources.map(() => []);
  const crossings = GATES.map(() => []);
  const tokens = cfg.triples
    .map((tr, k) => {
      const si = srcIndex.get(tr.from);
      if (si === undefined) throw new Error(`kgLive.triples: unknown source ${tr.from}`);
      const emit = EMIT0 + k * EMIT_GAP;
      const land = emit + FLIGHT;
      emitsBySource[si].push(emit);
      const hub = nodes[hubs[g.idx(tr.domain)]];
      const sx = CARD.x + CARD.w;
      const sy = CARD.ys[si] + CARD.h / 2;
      const ctrl = [{ x: sx + 10, y: sy }, { x: sx + 170, y: sy }, { x: hub.x - 220, y: hub.y }, { x: hub.x, y: hub.y }];
      const d = `M ${n(ctrl[0].x)} ${n(ctrl[0].y)} C ${n(ctrl[1].x)} ${n(ctrl[1].y)} ${n(ctrl[2].x)} ${n(ctrl[2].y)} ${n(ctrl[3].x)} ${n(ctrl[3].y)}`;
      GATES.forEach((gate, gi) => {
        const at = crossTime(ctrl, gate.x, emit);
        if (at !== null) crossings[gi].push(at);
      });
      const w = tr.text.length * 11 * 0.6 + 18;
      const pill = `<rect x="${n(-w / 2)}" y="-11" width="${n(w)}" height="22" rx="11" fill="${t.surface2}" stroke="${t.amber}" stroke-opacity="0.8"/><text x="0" y="4" text-anchor="middle" font-family="${MONO}" font-size="11" fill="${t.text}">${esc(tr.text)}</text>`;
      const motion = `<animateMotion path="${d}" dur="${CYCLE}s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;${kt(emit)};${kt(land)};1" calcMode="spline" keySplines="0 0 1 1;.45 0 .25 1;0 0 1 1"/>`;
      const fade = track("opacity", [[emit - 0.01, 0], [emit + 0.12, 1], [land - 0.3, 1], [land, 0]]);
      const ripple = `<circle cx="${n(hub.x)}" cy="${n(hub.y)}" r="8" fill="none" stroke="${t.amber}" stroke-width="2" opacity="0">${track("r", [[land, 8], [land + 0.7, 26]])}${track("opacity", [[land - 0.01, 0], [land + 0.02, 0.9], [land + 0.7, 0]])}</circle>`;
      return `<g opacity="0">${motion}${fade}${pill}</g>${ripple}`;
    })
    .join("\n");

  const cards = cfg.sources.map((s, i) => sourceCard(s, i, emitsBySource[i], t)).join("\n");

  // Pipeline gates in the middle lane: each flashes as a triple passes through it.
  const gates = GATES.map((gate, gi) => {
    const stops = [];
    for (const at of crossings[gi].sort((a, b) => a - b)) stops.push([at - 0.01, 0], [at + 0.04, 1], [at + 0.5, 0]);
    const flash = stops.length
      ? `<path d="M ${gate.x} 112 V 418" stroke="${t.amber}" stroke-width="2" opacity="0">${track("opacity", stops)}</path>`
      : "";
    return `<path d="M ${gate.x} 112 V 418" stroke="${t.faint}" stroke-opacity="0.5" stroke-dasharray="3 5"/>${flash}
<text x="${gate.x}" y="90" text-anchor="middle" font-family="${MONO}" font-size="10.5" letter-spacing="1" fill="${t.faint}">${gate.label.toUpperCase()}</text>`;
  }).join("\n");

  // --- header ticker: graph version and size after every batch ---
  const counts = [];
  for (let b = 0; b <= batches; b += 1) {
    counts.push({
      nodes: nodes.filter((x) => x.batch <= b).length,
      edges: edges.filter((e) => e.batch <= b).length,
      merged: edges.filter((e) => e.kind === "merge" && e.batch <= b).length
    });
  }
  const ticker = counts
    .map((c, b) => {
      const from = b === 0 ? 0 : arrive(b);
      const to = b === batches ? RESET + 0.7 : arrive(b + 1);
      const stops = b === 0
        ? [[arrive(1), 1], [arrive(1) + 0.01, 0], [RESET + 0.7, 0], [RESET + 0.71, 1]]
        : [[from - 0.01, 0], [from, 1], [to, 1], [to + 0.01, 0]];
      return `<text x="${W - 36}" y="40" text-anchor="end" font-family="${MONO}" font-size="12" fill="${t.faint}" opacity="0">graph <tspan fill="${t.accent}">v${b}</tspan> · ${c.nodes} nodes · ${c.edges} edges · ${c.merged} merged${track("opacity", stops)}</text>`;
    })
    .join("");

  const cmd = esc(cfg.command).replace(/(--[a-z-]+)/g, `<tspan fill="${t.accent}">$1</tspan>`);
  const lane = (x, text, anchor = "start") => `<text x="${x}" y="90" text-anchor="${anchor}" font-family="${MONO}" font-size="10.5" letter-spacing="1" fill="${t.faint}">${text}</text>`;

  const out = `<rect width="${W}" height="${H}" rx="18" fill="${t.bg}" stroke="${t.border}"/>
<text x="36" y="40" font-family="${MONO}" font-size="12.5" fill="${t.muted}"><tspan fill="${t.green}">kg$</tspan> ${cmd}</text>
${ticker}
${lane(CARD.x, "SOURCES")}${lane(G.x0, "GRAPH")}
${gates}
${cards}
<g>${edgeSvg}</g>
<g>${nodeSvg}</g>
${domainLabels}
${qSvg.join("\n")}
${tokens}
<rect x="${CARD.x}" y="${consoleY}" width="${W - CARD.x * 2}" height="72" rx="12" fill="${t.surface}" stroke="${t.border}"/>
${consoleSvg.join("\n")}
<text x="${W - CARD.x - 18}" y="${consoleY + 28}" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${t.faint}"><tspan fill="${t.violet}">●</tspan> domain  <tspan fill="${t.accent}">●</tspan> entity  <tspan fill="${t.violet}">┅</tspan> merged  <tspan fill="${t.amber}">━</tspan> answer path</text>`;

  return frame({
    width: W,
    height: H,
    title: "A knowledge graph building itself",
    desc: `Papers, manuals and sensor streams emit triples that grow a graph across ${cfg.domains.join(", ")} in batches, then an agent answers questions by walking three-hop paths: ${cfg.queries.map((q) => q.ask).join("; ")}.`,
    defs: clips.join(""),
    style: style.join("\n"),
    body: out
  });
}
