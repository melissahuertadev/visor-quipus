import PaginaContenido from "../../componentes/PaginaContenido";
import html from "../contenido/validacion.html?raw";
import "../../estilos/validacion.css";
import { iniciar } from "../scripts/validacion";

export default function Validacion() {
  return <PaginaContenido pagina="validacion" titulo="¿Es casualidad?" html={html} iniciar={iniciar} plegar={["respuesta"]} />;
}
