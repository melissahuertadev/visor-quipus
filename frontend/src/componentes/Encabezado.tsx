import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { EMBLEMA_SVG } from "./emblema";
import { PAGINAS } from "../rutas";

// Encabezado común: marca, «Entrar a la sala» y el menú a pantalla completa.
export default function Encabezado({ aqui }: { aqui: string }) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    document.documentElement.classList.toggle("menu-on", abierto);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && abierto) { setAbierto(false); boton.current?.focus(); } };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [abierto]);
  return (
    <>
      <header className="sitehead">
        <div className="in">
          <Link className="brand" to="/">
            <span dangerouslySetInnerHTML={{ __html: EMBLEMA_SVG }} style={{ display: "inline-flex" }} />
            <span className="b1">Buscador de</span> <span className="b2">Huánuco</span>
          </Link>
          <div className="head-acts">
            {aqui !== "sala" && <Link className="pill" to="/sala">Entrar a la sala <span aria-hidden="true">↗</span></Link>}
            <button ref={boton} type="button" className="round menu-btn" aria-expanded={abierto} aria-controls="menu" aria-label="Menú" onClick={() => setAbierto(!abierto)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14" /></svg>
            </button>
          </div>
        </div>
      </header>
      <nav id="menu" className="menu" hidden={!abierto} aria-label="Secciones">
        <button type="button" className="round menu-x" aria-label="Cerrar menú" onClick={() => setAbierto(false)}>✕</button>
        <ol>
          {PAGINAS.map(([href, clave, titulo], i) => (
            <li key={clave}>
              <Link to={href} aria-current={clave === aqui ? "page" : undefined} onClick={() => setAbierto(false)}><i>{String(i + 1).padStart(2, "0")}</i>{titulo}</Link>
            </li>
          ))}
        </ol>
        <p className="menu-foot"><i>Binary Warmis · Hackatón Global del Quipu 2026</i></p>
      </nav>
    </>
  );
}
