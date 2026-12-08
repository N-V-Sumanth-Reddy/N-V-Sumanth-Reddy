import { MONO, SANS, esc, frame, n } from "./theme.mjs";

const W = 1200;
const H = 400;
const CYCLE = 14;
const DRAW = 6; // seconds to draw the curve
const PLOT = { x0: 90, x1: 1110, y0: 96, y1: 300 };

// Checkpoints are evenly spaced epochs, so no dates are needed.
// The metric only climbs: steady learning plus a step up with every new domain.
function metric(pos, boosts) {
  let value = 0.08 + 0.5 * (1 - Math.exp(-pos / 1.6));
  for (const s of boosts) value += 0.09 / (1 + Math.exp(-(pos - s + 0.12) / 0.09));
  return value;
}

export function careerSvg(config, t) {
  const log = config.career;
  const handle = config.profile.handle ?? config.profile.short.toLowerCase();
  const last = log.length - 1;
  const x = (pos) => PLOT.x0 + (pos / last) * (PLOT.x1 - PLOT.x0);
  const boosts = log.map((c, i) => (c.boost ? i : null)).filter((i) => i !== null);
  const peak = metric(last, boosts);
  const acc = (pos) => (metric(pos, boosts) / peak) * 0.94;
  const scaleY = (v) => PLOT.y1 - 8 - v * (PLOT.y1 - PLOT.y0 - 8);

  const steps = 220;
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const pos = (last * i) / steps;
    pts.push([x(pos), scaleY(acc(pos))]);
  }
  const d = `M ${pts.map(([a, b]) => `${n(a)} ${n(b)}`).join(" L ")}`;
  const area = `${d} L ${n(PLOT.x1)} ${PLOT.y1} L ${PLOT.x0} ${PLOT.y1} Z`;

  // Leaders run through the axis at each checkpoint, so ticks are marks without labels.
  const ticks = log.map((_, i) => `<path d="M ${n(x(i))} ${PLOT.y1 - 3} V ${PLOT.y1 + 3}" stroke="${t.faint}"/>`).join("");

  const marks = log
    .map((c, i) => {
      const cx = x(i);
      const cy = scaleY(acc(i));
      const at = DRAW * ((cx - PLOT.x0) / (PLOT.x1 - PLOT.x0)) + 0.3;
      const k = (at / CYCLE).toFixed(4);
      const k2 = ((at + 0.4) / CYCLE).toFixed(4);
      const up = i % 2 === 0;
      const isLast = i === last;
      const ly = up ? PLOT.y0 - 22 : PLOT.y1 + 66;
      const anchor = cx > PLOT.x1 - 140 ? "end" : cx < PLOT.x0 + 90 ? "start" : "middle";
      const lx = anchor === "end" ? cx + 6 : anchor === "start" ? cx - 6 : cx;
      const color = isLast ? t.green : c.boost ? t.violet : t.accent;
      const ring = isLast
        ? `<circle cx="${n(cx)}" cy="${n(cy)}" r="6" fill="none" stroke="${t.green}"><animate attributeName="r" values="6;16;6" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;1" dur="2s" repeatCount="indefinite"/></circle>`
        : "";
      const show = `<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;${k};${k2};0.94;1" dur="${CYCLE}s" repeatCount="indefinite"/>`;
      const leaderEnd = up ? ly + 24 : ly - 30;
      return `<g opacity="0">${show}
<path d="M ${n(cx)} ${n(cy)} V ${n(leaderEnd)}" stroke="${color}" stroke-opacity="0.45" stroke-dasharray="2 3"/>
<circle cx="${n(cx)}" cy="${n(cy)}" r="5" fill="${t.bg}" stroke="${color}" stroke-width="2"/>${ring}
<text x="${n(lx)}" y="${n(ly - 16)}" text-anchor="${anchor}" font-family="${MONO}" font-size="10.5" fill="${color}">${esc(c.tag)}</text>
<text x="${n(lx)}" y="${n(ly)}" text-anchor="${anchor}" font-family="${SANS}" font-size="14" font-weight="650" fill="${t.text}">${esc(c.title)}</text>
<text x="${n(lx)}" y="${n(ly + 17)}" text-anchor="${anchor}" font-family="${SANS}" font-size="12" fill="${t.muted}">${esc(c.detail)}</text></g>`;
    })
    .join("\n");

  const kDraw = (DRAW / CYCLE).toFixed(4);
  const style = `
.curve { stroke-dasharray: 2400; animation: draw ${CYCLE}s ease-in-out infinite both; }
.area { animation: fade ${CYCLE}s ease-in-out infinite both; }
@keyframes draw { 0% { stroke-dashoffset: 2400; } ${(kDraw * 100).toFixed(1)}%, 94% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes fade { 0%, 10% { opacity: 0; } ${(kDraw * 100).toFixed(1)}%, 94% { opacity: 1; } 100% { opacity: 0; } }`;

  const defs = `<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow * 0.5}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient>
<linearGradient id="stroke" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.violet}"/><stop offset="0.6" stop-color="${t.accent}"/><stop offset="1" stop-color="${t.green}"/></linearGradient>`;

  const body = `<rect width="${W}" height="${H}" rx="18" fill="${t.bg}" stroke="${t.border}"/>
<text x="40" y="40" font-family="${MONO}" font-size="12.5" fill="${t.muted}"><tspan fill="${t.accent}">&gt;&gt;&gt;</tspan> ${esc(handle)}.fit(domains, epochs=${log.length}, monitor="answer_grounding", early_stopping=<tspan fill="${t.green}">False</tspan>)</text>
<text x="${W - 40}" y="40" text-anchor="end" font-family="${MONO}" font-size="11" fill="${t.faint}"><tspan fill="${t.accent}">━</tspan> grounding  <tspan fill="${t.violet}">●</tspan> new domain  <tspan fill="${t.green}">●</tspan> next checkpoint</text>
<path d="M ${PLOT.x0} ${PLOT.y1} H ${PLOT.x1}" stroke="${t.border}"/>
${ticks}
<path class="area" d="${area}" fill="url(#fill)"/>
<path class="curve" d="${d}" fill="none" stroke="url(#stroke)" stroke-width="2.6" stroke-linecap="round"/>
${marks}`;

  return frame({
    width: W,
    height: H,
    title: "Career as a training run",
    desc: `A rising curve through ${log.length} checkpoints: ${log.map((c) => `${c.title} (${c.detail})`).join("; ")}.`,
    defs,
    style,
    body
  });
}
