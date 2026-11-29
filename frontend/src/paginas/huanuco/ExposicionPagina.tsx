import { useEffect } from "react";
import Exposicion from "../../exposicion/Exposicion";
import "../../huanuco/estilos-originales.css";
import "../../huanuco/ajustes.css";
import "../../exposicion/deck.css";

// Exposición a pantalla completa (sin encabezado del sitio): el deck del proyecto con las láminas del método.
export default function ExposicionPagina() {
  useEffect(() => {
    document.title = "Exposición · Buscador de Huánuco";
    document.documentElement.classList.add("modo-expo");
    return () => document.documentElement.classList.remove("modo-expo");
  }, []);
  return <Exposicion />;
}
