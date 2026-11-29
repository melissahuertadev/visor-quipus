import PaginaContenido from "../../componentes/PaginaContenido";
import html from "../contenido/procedencia.html?raw";
import "../../estilos/procedencia.css";
import { iniciar } from "../scripts/procedencia";

export default function Procedencia() {
  return <PaginaContenido pagina="procedencia" titulo="Procedencia y ética" html={html} iniciar={iniciar} plegar={["tabla"]} />;
}
