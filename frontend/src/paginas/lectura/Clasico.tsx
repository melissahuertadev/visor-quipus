import { useEffect } from "react";
import Encabezado from "../../componentes/Encabezado";
import html from "../contenido/explorador-clasico.html?raw";
import "../../estilos/explorador-clasico.css";
import { iniciar } from "../scripts/explorador-clasico";

// Vista clásica (esquema, franja enlazada y 3D anterior), con datos desde la API.
export default function Clasico() {
  useEffect(() => {
    document.title = "Explorador clásico";
    const fin = iniciar();
    return () => { if (typeof fin === "function") fin(); };
  }, []);
  return (
    <div className="pg-explorador-clasico">
      <Encabezado aqui="clasico" />
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
