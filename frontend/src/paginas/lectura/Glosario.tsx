import PaginaContenido from "../../componentes/PaginaContenido";
import html from "../contenido/glosario.html?raw";
import "../../estilos/glosario.css";
import { iniciar } from "../scripts/glosario";

export default function Glosario() {
  return <PaginaContenido pagina="glosario" titulo="Glosario" html={html} iniciar={iniciar} plegar={[]} />;
}
