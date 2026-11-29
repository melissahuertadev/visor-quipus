// Adapta los estilos originales de las páginas de Huánuco al sistema de diseño:
// - cada regla queda acotada a .pg-huanuco (no toca el resto del sitio);
// - se quitan las reglas globales (:root, body, #root, h1/h2, button…), que ya da estilo.css;
// - los colores fijos pasan a los tokens (--ink, --muted, --line, --panel, --bg, --accent, --ok),
//   así la página sigue el tema claro y el oscuro.
// Uso: node scripts/acotar-css.mjs (lee src/melissa/*.orig.css, escribe src/melissa/*.css).
import fs from "node:fs";
import postcss from "postcss";

const PREFIJO = ".pg-huanuco";
const GLOBALES = /^(:root|\*|body|html|#root|h1|h2|h3|p|button|input|:focus-visible)(\s*,|$)/;

function hsl(hex) {
  let h = hex.slice(1);
  if (h.length <= 4) h = [...h].map((c) => c + c).join("");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let hue = 0;
  if (d) hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (hue * 60 + 360) % 360, s, l, a };
}

function token(hex) {
  const { h, s, l, a } = hsl(hex);
  let t;
  if (s > 0.2 && h >= 80 && h <= 180) t = "--ok";
  else if (s > 0.25 && (h < 12 || h > 340)) t = "--accent";
  else if (l > 0.72) t = "--ink";
  else if (l > 0.45) t = s > 0.45 ? "--accent" : "--muted";
  else if (l < 0.13) t = "--bg";
  else if (l < 0.2) t = "--panel";
  else t = "--line";
  return a < 0.995 ? `color-mix(in srgb, var(${t}) ${Math.round(a * 100)}%, transparent)` : `var(${t})`;
}

const enKeyframes = (n) => { for (let p = n.parent; p; p = p.parent) if (p.type === "atrule" && /keyframes$/.test(p.name)) return true; return false; };

const plugin = {
  postcssPlugin: "acotar-estilos",
  Once(root) {
    root.walkRules((regla) => {
      if (enKeyframes(regla)) return;
      if (regla.parent.type === "root" && GLOBALES.test(regla.selector.trim())) { regla.remove(); return; }
      regla.selectors = regla.selectors.map((s) => `${PREFIJO} ${s}`);
    });
    root.walkDecls((d) => {
      if (d.prop.startsWith("--")) return d.parent.selector?.includes(":root") ? d.remove() : undefined;
      d.value = d.value.replace(/#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b/g, token);
    });
    root.walkRules((r) => { if (!r.nodes.length) r.remove(); });
  },
};

const MAPA = `/* Generado por scripts/acotar-css.mjs desde ${"<archivo>"}.orig.css: no editar a mano. */
${PREFIJO} { --surface: var(--panel); --inset: var(--bg); --border: var(--line); --reconstruction-accent: var(--accent); }
`;
for (const nombre of ["estilos-originales", "como-funciona"]) {
  const ruta = new URL(`../src/huanuco/${nombre}.orig.css`, import.meta.url);
  const css = fs.readFileSync(ruta, "utf8");
  const out = await postcss([plugin]).process(css, { from: undefined });
  const cabecera = nombre === "estilos-originales" ? MAPA.replace("<archivo>", nombre) : `/* Generado por scripts/acotar-css.mjs desde ${nombre}.orig.css: no editar a mano. */\n`;
  fs.writeFileSync(new URL(`../src/huanuco/${nombre}.css`, import.meta.url), cabecera + out.css);
}
