import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Encabezado from "../componentes/Encabezado";
import DiagramaQU1001 from "../componentes/DiagramaQU1001";
import { api, type Resumen } from "../api";
import "../estilos/inicio.css";

const FOTOS = ["kh0494", "qu1001", "kh0321", "kh0480", "kh0131", "kh0408"];
const PROF = [1.2, 0.6, 1, 0.8, 0.5, 1.1];
const NOTA: Record<string, string> = {
  QU1001: "Pieza de referencia — reconstrucción moderna", KH0494: "el candidato más firme",
  KH0480: "resiste la mezcla de grupos enteros", KH0131: "pequeño, 11 colgantes", KH0408: "el método, paso a paso",
  KH0321: "el 6.º, entra en lugar de KH0008",
};
const RUTAS: [string, string, string][] = [
  ["/sala", "Sala de quipus", "Las piezas en 3D, cuerda por cuerda"],
  ["/corpus", "Todo el corpus", "Los 584 registros alrededor de Huánuco"],
  ["/coincidencias", "Coincidencias con Huánuco", "Seis repartos frente al modelo"],
  ["/como-funciona", "Cómo funciona", "El método paso a paso, con KH0408"],
  ["/validacion", "¿Es casualidad?", "Mezclas, modelos falsos y ataques"],
  ["/metodo", "Método y datos", "El modelo, las firmas y sus límites"],
  ["/procedencia", "Procedencia y ética", "De dónde viene cada pieza y quién la guarda"],
  ["/glosario", "Glosario", "Cuerdas, nudos, p, q, en palabras simples"],
  ["/exposicion", "Exposición", "La presentación del proyecto, a pantalla completa"],
  ["/clasico", "Vista esquemática", "Cada quipu en 2D, nudo por nudo"],
];

export default function Inicio() {
  const hero = useRef<HTMLElement>(null);
  const [piezas, setPiezas] = useState<Resumen[]>([]);
  useEffect(() => {
    document.title = "Buscador de Huánuco";
    api.sala().then((s) => setPiezas(s.slice(0, 6))).catch(() => setPiezas([]));
  }, []);
  const mover = (e: React.PointerEvent) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !hero.current) return;
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    hero.current.querySelectorAll<HTMLElement>(".float").forEach((f, i) => {
      f.style.setProperty("--x", `${-x * 26 * PROF[i]}px`); f.style.setProperty("--y", `${-y * 20 * PROF[i]}px`);
    });
  };
  const nombre = (r: Resumen) => (r.k === "QU1001" ? "Huánuco 1549" : r.kh || r.qu || r.k);
  return (
    <>
      <Encabezado aqui="inicio" />
      <main>
        <section className="hero" ref={hero} onPointerMove={mover}>
          {FOTOS.map((f) => <img key={f} className="float" src={`/img/piezas/${f}.jpg`} alt="" />)}
          <div className="hero-in">
            <i className="meta-i">Hackatón Global del Quipu 2026 · Binary Warmis</i>
            <h1>El quipu de Huánuco</h1>
            <p className="sub">¿Hay en el corpus quipus del género del que se leyó en 1549?</p>
            <div className="hero-acts">
              <Link className="pill solid" to="/sala">Entrar a la sala <span aria-hidden="true">↗</span></Link>
              <Link className="pill" to="/corpus">Ver todo el corpus <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </section>

        <section className="blk"><div className="wrap">
          <div className="blk-head"><div><h2>La respuesta</h2><p>Hay estructuras compatibles, pero ninguna resiste todas las pruebas.</p></div>
            <Link className="pill" to="/validacion">Ver las pruebas <span aria-hidden="true">↗</span></Link></div>
          <ol className="frases">
            <li><i>01</i><span>Hay estructura en el corpus, pero no es propia de Huánuco.</span></li>
            <li><i>02</i><span>Cuatro métodos independientes no coinciden en ningún quipu.</span></li>
            <li><i>03</i><span>Lo que parece propio de Huánuco depende de colores que el testimonio de 1549 no registra.</span></li>
          </ol>
        </div></section>

        <section className="blk"><div className="wrap">
          <div className="blk-head"><div><h2>Las piezas</h2><p>La de referencia y los cinco candidatos condicionales, reconstruidos desde sus datos. KH0008, que se parece solo por el color, quedó como curiosidad.</p></div>
            <Link className="pill" to="/sala">Recorrer la sala <span aria-hidden="true">↗</span></Link></div>
          <div className="piezas">
            {piezas.map((r) => {
              const id = r.k === "QU1001" ? "QU1001" : r.kh || r.k;
              return (
                <Link key={r.k} className="pieza" to={`/sala/${encodeURIComponent(id)}`}>
                  <img src={`/img/piezas/${id.toLowerCase()}.jpg`} alt={`Reconstrucción 3D de ${nombre(r)}`} loading="lazy" />
                  <b>{nombre(r)}</b>
                  <i>{r.k === "QU1001" ? NOTA.QU1001 : `${r.prov || "Sin procedencia"} — ${NOTA[id] || ""}`}</i>
                </Link>
              );
            })}
          </div>
        </div></section>

        <section className="blk"><div className="wrap">
          <div className="blk-head"><div><h2>El modelo</h2><p>QU1001: 26 colgantes en 7 grupos. Estatal (800 + 700) + 500 = 2.000; local (800 + 580) + 500 = 1.880.</p></div></div>
          <div className="card figure"><DiagramaQU1001 /></div>
          <details className="vitrina"><summary>Cómo leer el dibujo <small>nudos, grupos y colores</small></summary><div className="vbody prose">
            <p>Los puntos son nudos simples (arriba centenas, al medio decenas) y la barra de abajo es un nudo largo de unidades. Debajo de cada cuerda va su valor. Los grupos 1, 2 y 6 forman el bloque estatal; 3, 4 y 7, el local; el grupo 5 queda fuera de las sumas.</p>
            <p>Los colores son elecciones de la reconstrucción de Alejo Rojas: el testimonio de 1549 no registra colores, y el espaciado es ilustrativo.</p>
          </div></details>
        </div></section>

        <section className="blk"><div className="wrap">
          <div className="blk-head"><div><h2>Recorrer el trabajo</h2></div></div>
          <ol className="rutas">
            {RUTAS.map(([href, t, s], i) => {
              const inner = <><i>{String(i + 1).padStart(2, "0")}</i><div><strong>{t}</strong><span>{s}</span></div><em>↗</em></>;
              return <li key={href}><Link to={href}>{inner}</Link></li>;
            })}
          </ol>
        </div></section>
      </main>
      <footer className="sitefoot"><div className="in"><span>Binary Warmis · Hackatón Global del Quipu 2026</span><span>Datos: Open Quipu (OKR 2.1.0, MIT) · ficha QU1001 de Alejo Rojas · solo corpus oficial</span></div></footer>
    </>
  );
}
