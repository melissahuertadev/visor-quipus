import PaginaContenido from "../../componentes/PaginaContenido";
import html from "../contenido/metodo.html?raw";
import "../../estilos/metodo.css";


export default function Metodo() {
  return <PaginaContenido pagina="metodo" titulo="Método y datos" html={html} plegar={["modelo"]} />;
}
