// Dibujo de QU1001 con sus nudos (los mismos datos que el visor: analysis/quipu/huanuco.py).
// Antes lo dibujaba paginas/scripts/presentacion.ts con el DOM; ahora es SVG de React.
type Colgante = [orden: number, valor: number, color: string, grupo: number];
const COLGANTES: Colgante[] = [
  [1, 400, "W", 1], [2, 400, "W:KB", 1],
  [3, 150, "KB", 2], [4, 150, "KB", 2], [5, 200, "W", 2], [6, 200, "W", 2],
  [7, 120, "AB", 3], [8, 60, "AB", 3], [9, 120, "AB", 3], [10, 60, "AB", 3], [11, 400, "W", 3], [12, 40, "W", 3],
  [13, 240, "AB", 4], [14, 40, "W", 4], [15, 40, "W", 4], [16, 40, "W", 4], [17, 60, "W", 4], [18, 40, "AB", 4], [19, 40, "W", 4], [20, 40, "W", 4], [21, 40, "W", 4],
  [22, 68, "BL", 5], [23, 40, "GG", 5], [24, 40, "GG", 5],
  [25, 500, "W", 6],
  [26, 500, "W:KB", 7],
];
const SUBS: [madre: number, valor: number, color: string][] = [[3, 10, "BL"], [4, 20, "BL"]];
const ESPACIO: Record<number, number> = { 1: 2, 2: 4, 3: 2, 4: 3, 5: 6, 6: 2, 7: 0 };
const BLOQUE: Record<number, "est" | "loc" | "oth"> = { 1: "est", 2: "est", 6: "est", 3: "loc", 4: "loc", 7: "loc", 5: "oth" };
const RGB: Record<string, string> = { W: "#ffffff", KB: "#38170c", AB: "#a86540", BL: "#919192", GG: "#575e4e" };
const miles = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const PASO = 50, HUECO = 15, ARRIBA = 34, ABAJO = 318, FILAS = [66, 156, 244];
const xs: Record<number, number> = {};
let x = 34, prev: number | null = null;
for (const [orden, , , g] of COLGANTES) {
  if (prev !== null) x += PASO + (g !== prev ? (ESPACIO[prev] || 0) * HUECO : 0);
  xs[orden] = x; prev = g;
}
const ANCHO = x + 40, ALTO = 470;
const grupos = new Map<number, { xs: number[]; suma: number }>();
for (const [orden, valor, , g] of COLGANTES) {
  const G = grupos.get(g) ?? { xs: [], suma: 0 };
  G.xs.push(xs[orden]!); G.suma += valor; grupos.set(g, G);
}
const relleno = (c: string) => (c === "W:KB" ? "url(#qu1001-wkb)" : RGB[c] || "#999");

function Nudos({ cx, valor }: { cx: number; valor: number }) {
  const c = Math.floor(valor / 100), d = Math.floor((valor % 100) / 10), u = valor % 10;
  return (
    <>
      {Array.from({ length: c }, (_, k) => <circle key={`c${k}`} cx={cx} cy={FILAS[0]! + k * 12} r={5.5} className="knot" />)}
      {Array.from({ length: d }, (_, k) => <circle key={`d${k}`} cx={cx} cy={FILAS[1]! + k * 12} r={5.5} className="knot" />)}
      {u > 0 && <rect x={cx - 6} y={FILAS[2]! - 4} width={12} height={6 + u * 5} rx={5} className="knot" />}
    </>
  );
}

export default function ModeloQU1001() {
  return (
    <svg className="svgm" viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img"
         aria-label="Dibujo de QU1001: 26 colgantes y 2 subsidiarias en 7 grupos, con sus nudos y valores.">
      <defs>
        <pattern id="qu1001-wkb" patternUnits="userSpaceOnUse" width={12} height={12} patternTransform="rotate(35)">
          <rect width={12} height={12} fill={RGB.W} /><rect width={6} height={12} fill={RGB.KB} />
        </pattern>
      </defs>
      <line x1={10} x2={ANCHO - 10} y1={ARRIBA} y2={ARRIBA} className="prim" />
      {SUBS.map(([madre, valor, color]) => {
        const x0 = xs[madre]!, x1 = x0 + 17;
        return (
          <g key={madre}>
            <path d={`M${x0} 112 L${x1} 132 L${x1} 236`} fill="none" stroke={RGB[color]} strokeWidth={8} strokeLinecap="round" />
            {Array.from({ length: Math.floor(valor / 10) }, (_, k) => <circle key={k} cx={x1} cy={160 + k * 12} r={5} className="knot" />)}
            <text x={x1 + 3} y={264} textAnchor="middle" fontSize={20} className="mut">{valor}</text>
          </g>
        );
      })}
      {COLGANTES.map(([orden, valor, color]) => {
        const cx = xs[orden]!;
        return (
          <g key={orden}>
            <rect x={cx - 6.5} y={ARRIBA} width={13} height={ABAJO - ARRIBA} rx={6.5} fill={relleno(color)} className="cordo" />
            <Nudos cx={cx} valor={valor} />
            <text x={cx} y={ABAJO + 32} textAnchor="middle" fontSize={22} fontWeight={500}>{valor}</text>
          </g>
        );
      })}
      {[...grupos].map(([g, G]) => {
        const a = Math.min(...G.xs) - 12, b = Math.max(...G.xs) + 12, m = (a + b) / 2, k = BLOQUE[g] ?? "oth";
        return (
          <g key={g}>
            <line x1={a} x2={b} y1={372} y2={372} className={`br-${k}`} />
            <text x={m} y={408} textAnchor="middle" fontSize={26} fontWeight={700} className={k}>G{g}</text>
            <text x={m} y={438} textAnchor="middle" fontSize={23} className={k === "oth" ? "mut" : ""}>{miles(G.suma)}</text>
            {k === "oth" && <text x={m} y={464} textAnchor="middle" fontSize={19} className="mut">fuera</text>}
          </g>
        );
      })}
    </svg>
  );
}
