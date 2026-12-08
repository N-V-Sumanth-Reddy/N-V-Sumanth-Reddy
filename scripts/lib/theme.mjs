// Teal / indigo / lime: graph-database colours, so nodes, edges and paths read clearly in both themes.
export const themes = {
  dark: {
    name: "dark",
    bg: "#0b0f14",
    surface: "#121821",
    surface2: "#18212c",
    border: "#243041",
    text: "#e8edf3",
    muted: "#9aa7b6",
    faint: "#4b5867",
    accent: "#2dd4bf",
    violet: "#818cf8",
    green: "#a3e635",
    amber: "#fbbf24",
    rose: "#fb7185",
    glow: 0.32
  },
  light: {
    name: "light",
    bg: "#f8fafb",
    surface: "#ffffff",
    surface2: "#f0f4f6",
    border: "#d9e2e8",
    text: "#0f172a",
    muted: "#475569",
    faint: "#94a3b8",
    accent: "#0f766e",
    violet: "#4f46e5",
    green: "#4d7c0f",
    amber: "#b45309",
    rose: "#be123c",
    glow: 0.16
  }
};

export const SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
export const MONO = "'JetBrains Mono', 'SF Mono', Consolas, 'Liberation Mono', 'Courier New', monospace";

export function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Deterministic PRNG so regenerating with the same inputs gives byte-identical SVGs.
export function rng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(random) {
  const u = Math.max(random(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

export function wrap(text, maxChars) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && (line + " " + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export const n = (value) => Number(value.toFixed(1));

export function frame({ width, height, title, desc, body, style = "", defs = "" }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<defs>${defs}<style>${style}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style></defs>
${body}
</svg>
`;
}
