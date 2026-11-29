import { lazy, Suspense, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import Encabezado from "../componentes/Encabezado";
import hud from "../museo/hud.html?raw";
import "../estilos/museo.css";
import { iniciar, destruir } from "../museo/main";
import { extras } from "../museo/ui";

// El comparador cuerda a cuerda se baja solo cuando alguien abre esa sección del cajón.
const ComparadorSala = lazy(() => import("../huanuco/ComparadorSala"));

// La sala de quipus: el motor 3D (three.js) se monta sobre la interfaz fija de hud.html.
export default function Sala() {
  useEffect(() => {
    const b = document.body;
    b.classList.add("inmersivo"); b.dataset.vista = "sala"; b.dataset.pagina = "explorador";
    document.title = "Sala de quipus";
    const raices = new Set<Root>();
    extras.comparador = (el, rec) => {
      const raiz = createRoot(el);
      raices.add(raiz);
      raiz.render(<Suspense fallback={<p className="note">Cargando comparación…</p>}><ComparadorSala clave={rec.k} kh={rec.kh || rec.k} /></Suspense>);
      return () => { raices.delete(raiz); setTimeout(() => raiz.unmount()); };
    };
    iniciar();
    return () => {
      extras.comparador = null;
      raices.forEach((r) => setTimeout(() => r.unmount()));
      destruir(); b.classList.remove("inmersivo", "cajon-on", "foto"); delete b.dataset.vista; };
  }, []);
  return (
    <>
      <Encabezado aqui={location.pathname === "/corpus" ? "corpus" : "sala"} />
      <div dangerouslySetInnerHTML={{ __html: hud }} />
    </>
  );
}
