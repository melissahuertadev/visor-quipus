// Pruebas del comparador cuerda a cuerda.
// Leen los datos generados en plataforma/datos/; si faltan (sin análisis corrido), se saltan.
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { compareQuipus } from "../src/comparador/patternMatcher";
import type { CuerdaCruda, ReferenciaHuanuco } from "../src/huanuco/tipos";

const DATOS = new URL("../../plataforma/datos/", import.meta.url);
const leer = <T>(f: string): T | null => {
  const ruta = new URL(f, DATOS);
  return fs.existsSync(ruta) ? (JSON.parse(fs.readFileSync(ruta, "utf8")) as T) : null;
};
const ref = leer<ReferenciaHuanuco>("huanuco_reference.json");
const medium = leer<{ quipus: Record<string, CuerdaCruda[]> }>("quipus_medium.json");
const perfiles = leer<{ quipuId: string; recordIndex: number; khId: string; totalCords: number; mainCords: number; totalDescendants: number; maxDepth: number }[]>("corpus_profiles.json");

describe.skipIf(!ref)("control: Huánuco comparado consigo mismo", () => {
  const r = compareQuipus(ref!.cords, ref!.cords, { referenceBlocks: ref!.blocks });

  it.each(["sequenceGlobal", "sequencePositional", "sequenceAttributes"] as const)("%s da coincidencia total", (metodo) => {
    const s = r[metodo];
    expect(s.referenceCount).toBe(s.candidateCount);
    expect(s.coverage.gaps ?? 0).toBe(0);
    expect(s.coverage.colorMatchRate).toBe(1);
    expect(s.coverage.meanValueDifference).toBe(0);
    expect(s.coverage.bilateralCoverage).toBe(1);
  });

  it("la topología no tiene diferencias", () => {
    expect(r.topology.differences).toEqual({ mainCords: 0, totalDescendants: 0, maxDepth: 0 });
    expect(r.topology.reference.cyclesDetected).toBe(0);
  });
});

describe.skipIf(!ref || !medium || !perfiles)("KH0002 frente a Huánuco", () => {
  const perfil = perfiles!.find((p) => p.khId === "KH0002")!;
  const cuerdas = medium!.quipus[perfil.quipuId]!.filter((c) => c.record_index === perfil.recordIndex);
  const r = compareQuipus(ref!.cords, cuerdas, { referenceBlocks: ref!.blocks });

  it("la topología del candidato coincide con su perfil del corpus", () => {
    expect(cuerdas.length).toBe(perfil.totalCords);
    expect(r.topology.candidate.mainCords).toBe(perfil.mainCords);
    expect(r.topology.candidate.totalDescendants).toBe(perfil.totalDescendants);
    expect(r.topology.candidate.maxDepth).toBe(perfil.maxDepth);
  });

  it("las métricas quedan en rango", () => {
    for (const s of [r.sequenceGlobal, r.sequencePositional, r.sequenceAttributes]) {
      for (const v of [s.coverage.colorMatchRate, s.coverage.bilateralCoverage]) {
        if (v != null) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
      }
    }
    expect(r.groups.referenceGroups.length).toBe(ref!.blocks.length);
  });
});
