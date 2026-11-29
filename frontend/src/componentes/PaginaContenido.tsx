import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Encabezado from "./Encabezado";
import Pie from "./Pie";
import { plegarSecciones } from "../plegar";

type Props = { pagina: string; titulo: string; html: string; iniciar?: () => (() => void) | void; plegar?: string[] | null };

// Página de lectura: contenido HTML portado, con su script (gráficos, tablas) y secciones plegables.
// Los enlaces internos (/sala, /validacion…) navegan dentro de la app sin recargar.
export default function PaginaContenido({ pagina, titulo, html, iniciar, plegar = null }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const navegar = useNavigate();
  useEffect(() => {
    document.title = titulo;
    window.scrollTo(0, 0);
    const fin = iniciar?.();
    const deshacer = plegar && raiz.current ? plegarSecciones(raiz.current, plegar) : undefined;
    return () => { deshacer?.(); if (typeof fin === "function") fin(); };
  }, [pagina]); // eslint-disable-line react-hooks/exhaustive-deps
  const interceptar = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href");
    if (!a || !href || !href.startsWith("/") || href.startsWith("/api") || href.startsWith("/p/") || a.target || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    navegar(href);
  };
  return (
    <>
      <Encabezado aqui={pagina} />
      <div className={`pg-${pagina}`} ref={raiz} onClick={interceptar} dangerouslySetInnerHTML={{ __html: html }} />
      <Pie />
    </>
  );
}
