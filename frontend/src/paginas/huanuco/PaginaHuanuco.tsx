import { useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Encabezado from "../../componentes/Encabezado";
import Pie from "../../componentes/Pie";
import "../../huanuco/estilos-originales.css";
import "../../huanuco/ajustes.css";

// Marco de las páginas de Huánuco (coincidencias, cómo funciona): encabezado y pie comunes, estilos acotados a .pg-huanuco.
// Los enlaces internos (/sala, /como-funciona…) navegan dentro de la app; los «#sección» quedan como anclas.
export default function PaginaHuanuco({ pagina, titulo, children }: { pagina: string; titulo: string; children: ReactNode }) {
  const navegar = useNavigate();
  useEffect(() => { document.title = titulo; window.scrollTo(0, 0); }, [titulo]);
  const interceptar = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href");
    if (!a || !href || !href.startsWith("/") || href.startsWith("/api") || a.target || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    navegar(href);
  };
  return (
    <>
      <Encabezado aqui={pagina} />
      <div className={`pg-huanuco pg-${pagina}`} onClick={interceptar}>{children}</div>
      <Pie />
    </>
  );
}
