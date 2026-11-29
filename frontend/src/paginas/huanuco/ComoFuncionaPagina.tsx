import PaginaHuanuco from "./PaginaHuanuco";
import ComoFunciona from "../../huanuco/ComoFunciona";
import { referencia } from "../../huanuco/datos";

export default function ComoFuncionaPagina() {
  return <PaginaHuanuco pagina="como-funciona" titulo="Cómo funciona"><ComoFunciona reference={referencia} /></PaginaHuanuco>;
}
