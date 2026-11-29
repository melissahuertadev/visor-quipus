import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import "../vendor/tejido.js"; // define window.tejer (animación del emblema)
import type { ControlTejido } from "../vendor/tejido";

// Motor de la exposición: láminas de 1920 × 1080 escaladas a la ventana.
// Flechas, espacio o clic (tercio izquierdo: atrás) · N notas · F pantalla completa · Inicio/Fin.
// La lámina va en el hash (#7). Los contadores (data-count-to) se animan al entrar a su lámina.

export interface Lamina {
  id: string;
  capitulo?: string;
  clase?: string;
  cuerpo: ReactNode;
  notas: ReactNode;
}

function animarContadores(lamina: Element) {
  const els = [...lamina.querySelectorAll<HTMLElement>("[data-count-to]")].map((el) => {
    const { countTo, countDelay, countMin, countMax, countStyle } = el.dataset;
    const f = new Intl.NumberFormat("es-ES", {
      style: (countStyle as Intl.NumberFormatOptions["style"]) || "decimal",
      minimumFractionDigits: Number(countMin || 0), maximumFractionDigits: Number(countMax || 0),
      useGrouping: "always",
    } as unknown as Intl.NumberFormatOptions);
    el.textContent = f.format(0);
    return { el, f, v: Number(countTo), delay: Number(countDelay || 200) };
  });
  if (!els.length) return () => {};
  const t0 = performance.now();
  let raf = 0;
  const tick = (now: number) => {
    let sigue = false;
    for (const { el, f, v, delay } of els) {
      const p = Math.max(0, Math.min(1, (now - t0 - delay) / 900));
      el.textContent = f.format((1 - (1 - p) ** 3) * v);
      if (p < 1) sigue = true;
    }
    if (sigue) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); els.forEach(({ el, f, v }) => (el.textContent = f.format(v))); };
}

/** Número que cuenta desde 0 al mostrar su lámina. Sin animación (impresión, movimiento reducido) queda el valor final. */
export function Cuenta({ v, dec = 0, pct = false, delay = 200 }: { v: number; dec?: number; pct?: boolean; delay?: number }) {
  const f = new Intl.NumberFormat("es-ES", { style: pct ? "percent" : "decimal", minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: "always" } as unknown as Intl.NumberFormatOptions);
  return <span data-count-to={v} data-count-delay={delay} data-count-min={dec} data-count-max={dec} data-count-style={pct ? "percent" : "decimal"}>{f.format(v)}</span>;
}

const desdeHash = (n: number) => { const k = parseInt(location.hash.slice(1), 10); return Number.isFinite(k) ? Math.max(0, Math.min(n - 1, k - 1)) : 0; };

export default function Deck({ laminas, alternar }: { laminas: Lamina[]; alternar?: { href: string; texto: string } }) {
  const raiz = useRef<HTMLDivElement>(null);
  const escenario = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(() => desdeHash(laminas.length));
  const [notas, setNotas] = useState(false);
  const [cursor, setCursor] = useState(false);
  const tejidos = useRef<ControlTejido[]>([]);
  const ir = useCallback((n: number) => setI(Math.max(0, Math.min(laminas.length - 1, n))), [laminas.length]);

  // escala del escenario
  useEffect(() => {
    const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); if (escenario.current) escenario.current.style.transform = `translate(-50%, -50%) scale(${k})`; };
    fit(); addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);

  // emblemas: anudados de entrada; se vuelven a anudar al mostrar su lámina
  useEffect(() => {
    tejidos.current = [...(raiz.current?.querySelectorAll<SVGSVGElement>("svg.tejido") ?? [])].map((svg) => {
      const c = window.tejer(svg, { loop: true, duracion: 3500, pausa: 6000 }); c.detener(); return c;
    });
    const parar = () => tejidos.current.forEach((c) => c.detener());
    addEventListener("beforeprint", parar);
    return () => { parar(); removeEventListener("beforeprint", parar); };
  }, []);

  // lámina activa: hash, emblema y contadores
  useEffect(() => {
    history.replaceState(null, "", "#" + (i + 1));
    const s = raiz.current?.querySelectorAll(".s")[i];
    tejidos.current.forEach((c) => c.detener());
    const svg = s?.querySelector<SVGSVGElement>("svg.tejido") as (SVGSVGElement & { _tejido?: ControlTejido }) | null | undefined;
    svg?._tejido?.reiniciar();
    if (!s || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return animarContadores(s);
  }, [i]);

  // teclado, hash, mouse
  useEffect(() => {
    const ctrl = new AbortController(), signal = ctrl.signal;
    let t: ReturnType<typeof setTimeout> | undefined;
    addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); setI((n) => Math.min(laminas.length - 1, n + 1)); }
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); setI((n) => Math.max(0, n - 1)); }
      else if (k === "Home") setI(0);
      else if (k === "End") setI(laminas.length - 1);
      else if (k === "n" || k === "N") setNotas((v) => !v);
      else if (k === "f" || k === "F") { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
    }, { signal });
    addEventListener("hashchange", () => setI(desdeHash(laminas.length)), { signal });
    // deslizar en pantallas táctiles: izquierda avanza, derecha retrocede
    let x0: number | null = null, y0 = 0;
    addEventListener("touchstart", (e) => { x0 = e.touches[0]!.clientX; y0 = e.touches[0]!.clientY; }, { signal, passive: true });
    addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0]!.clientX - x0, dy = e.changedTouches[0]!.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) setI((n) => Math.max(0, Math.min(laminas.length - 1, n + (dx < 0 ? 1 : -1))));
    }, { signal, passive: true });
    addEventListener("mousemove", () => { setCursor(true); clearTimeout(t); t = setTimeout(() => setCursor(false), 1500); }, { signal });
    return () => { ctrl.abort(); clearTimeout(t); };
  }, [laminas.length]);

  const clic = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("a, button, #notas, .huanuco-group-table-scroll")) return;
    ir(e.clientX < innerWidth / 3 ? i - 1 : i + 1);
  };
  const capitulos = laminas.map((l) => l.capitulo).filter((c, j, a): c is string => !!c && a.indexOf(c) === j);
  const actual = laminas[i]!;

  return (
    <div ref={raiz} className={`deck pg-huanuco${cursor ? " cursor" : ""}`} onClick={clic}>
      <a id="salir" href="/">← Salir</a>
      <div id="stage" ref={escenario}>
        {laminas.map((l, j) => (
          <section key={l.id} id={`l-${l.id}`} className={`s ${l.clase ?? ""}${j === i ? " on" : ""}`} aria-hidden={j !== i} aria-label={l.id}>
            {l.capitulo && <p className="capitulo">{l.capitulo}</p>}
            {l.cuerpo}
            <span className="num-l">{j + 1} / {laminas.length}</span>
          </section>
        ))}
      </div>
      <nav className="capitulos" aria-label="Capítulos">
        {capitulos.map((c) => {
          const primera = laminas.findIndex((l) => l.capitulo === c);
          return <button key={c} type="button" aria-current={actual.capitulo === c} onClick={() => ir(primera)}>{c}</button>;
        })}
        {alternar && <a className="alternar" href={alternar.href}>{alternar.texto}</a>}
      </nav>
      {i === 0 && <p className="pista-tactil" aria-hidden="true">Toca o desliza para avanzar →</p>}
      <div id="prog" style={{ width: `${((i + 1) / laminas.length) * 100}%` }} />
      <section id="notas" hidden={!notas} aria-label="Notas del orador">
        <div className="in"><h3>Notas · lámina {i + 1}</h3><div>{actual.notas}</div></div>
      </section>
    </div>
  );
}
