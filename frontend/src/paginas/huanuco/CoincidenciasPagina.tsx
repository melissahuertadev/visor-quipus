import { useNavigate } from "react-router-dom";
import PaginaHuanuco from "./PaginaHuanuco";
import HuanucoReference from "../../huanuco/HuanucoReference";
import Coincidencias from "../../huanuco/Coincidencias";
import { referencia } from "../../huanuco/datos";

// Coincidencias por grupo frente al modelo de Huánuco .
export default function CoincidenciasPagina() {
  const navegar = useNavigate();
  return (
    <PaginaHuanuco pagina="coincidencias" titulo="Coincidencias con Huánuco">
      <main className="page coincidencias-page">
        <HuanucoReference reference={referencia} />
        <Coincidencias onExplore={(_quipu, kh) => navegar(`/sala/${kh}`)} />
      </main>
    </PaginaHuanuco>
  );
}
