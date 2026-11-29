// Corre los tres métodos de Loren (compareQuipus) sobre cada ficha KH del corpus Medium y escribe
// un archivo por método y variante con el formato de docs/CONTRATO_METODOS.md:
//   metodos/loren_{global,atributos,posicional}_{original,filtrado}.json
// Uso: node export_metodos.mjs [--db ruta/quipus.sqlite]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  VERSION, METODOS, VARIANTES, EXCLUYE_FILTRADO, EXCLUYE_ORIGINAL,
  cargarReferencia, cargarRegistros, evaluabilidad, comparar, puntajes, gruposModelo, clave,
} from "./comun.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const i = process.argv.indexOf("--db");
const db = i > 0 ? process.argv[i + 1] : undefined;

const t0 = Date.now();
const ref = cargarReferencia();
const regs = cargarRegistros(db);
const claves = new Set();
for (const r of regs) {
  if (claves.has(clave(r))) throw new Error(`clave repetida ${clave(r)}`);
  claves.add(clave(r));
}

const NOMBRE_VARIANTE = {
  original: "selección de cuerdas de Loren tal cual (getMainCords: sin padre y |okr_level| = 1)",
  filtrado: "colgantes principales con nuestros filtros antes de comparar",
};

fs.mkdirSync(path.join(AQUI, "metodos"), { recursive: true });
for (const [variante, seleccion] of Object.entries(VARIANTES)) {
  const salida = {};
  for (const m of Object.keys(METODOS)) {
    salida[m] = {
      metodo: `loren_${m}_${variante}`,
      version: VERSION,
      autoria: "Loren (Binary Warmis), visor-quipus rama binary-warmis, commit 84d84d4; adaptador del equipo",
      descripcion: `${METODOS[m].descripcion} Variante: ${NOMBRE_VARIANTE[variante]}.`,
      excluye: variante === "filtrado" ? EXCLUYE_FILTRADO : EXCLUYE_ORIGINAL,
      mayor_es_mejor: METODOS[m].mayor_es_mejor,
      parametros: { gapCost: 0.65, attributeMatchThreshold: 0.65, valores: "absolutos (sin escala)", color: "igualdad exacta del código" },
      ...(m === "posicional" ? { puntaje_declarado: "1 - costo medio por posición; hueco = 1; pareja sin atributos comparables = 1" } : {}),
      registros: {},
    };
  }
  for (const r of regs) {
    const main = seleccion(r.cords);
    const ev = evaluabilidad(main);
    let res = null, sc = null;
    if (ev.evaluable) {
      res = comparar(ref, main);
      sc = puntajes(res);
    }
    for (const m of Object.keys(METODOS)) {
      const fila = {
        quipu_id: r.quipu_id, record_index: r.record_index, registro: r.key,
        evaluable: ev.evaluable, motivo_no_evaluable: ev.motivo,
        puntaje: sc ? Number(sc[m].toFixed(6)) : null,
        cuerdas_principales: main.length,
      };
      if (res) {
        const { grupos, categorias } = gruposModelo(ref, res[METODOS[m].campo].alignment);
        fila.alineacion = { sentido: "registrado", grupos_modelo: grupos };
        fila.categorias = categorias;
      }
      salida[m].registros[clave(r)] = fila;
    }
  }
  for (const m of Object.keys(METODOS)) {
    const f = path.join(AQUI, "metodos", `loren_${m}_${variante}.json`);
    fs.writeFileSync(f, JSON.stringify(salida[m]));
    const n = Object.values(salida[m].registros).filter((x) => x.evaluable).length;
    console.log(`${path.relative(AQUI, f)}: ${n} evaluables de ${regs.length}`);
  }
}
console.log(`listo en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
