import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Inicio from "./paginas/Inicio";

// Cada página se carga aparte (la sala y la vista clásica traen three.js).
const Sala = lazy(() => import("./paginas/Sala"));
const Validacion = lazy(() => import("./paginas/lectura/Validacion"));
const Metodo = lazy(() => import("./paginas/lectura/Metodo"));
const Procedencia = lazy(() => import("./paginas/lectura/Procedencia"));
const Glosario = lazy(() => import("./paginas/lectura/Glosario"));
const Clasico = lazy(() => import("./paginas/lectura/Clasico"));
// Páginas de Huánuco (coincidencias, cómo funciona, exposición): sus componentes leen las coincidencias al cargarse, así que los datos van antes del import.
const conDatos = <T,>(f: () => Promise<T>) => () => import("./huanuco/datos").then((d) => d.cargarDatosHuanuco()).then(f);
const CoincidenciasPagina = lazy(conDatos(() => import("./paginas/huanuco/CoincidenciasPagina")));
const ComoFuncionaPagina = lazy(conDatos(() => import("./paginas/huanuco/ComoFuncionaPagina")));
const ExposicionPagina = lazy(conDatos(() => import("./paginas/huanuco/ExposicionPagina")));

// La presentación vive ahora en la exposición (se conserva el número de lámina del enlace).
function APresentacion() {
  const { hash } = useLocation();
  return <Navigate to={`/exposicion${hash}`} replace />;
}

export default function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/sala" element={<Sala />} />
        <Route path="/sala/:clave" element={<Sala />} />
        <Route path="/corpus" element={<Sala key="corpus" />} />
        <Route path="/validacion" element={<Validacion />} />
        <Route path="/metodo" element={<Metodo />} />
        <Route path="/procedencia" element={<Procedencia />} />
        <Route path="/glosario" element={<Glosario />} />
        <Route path="/presentacion" element={<APresentacion />} />
        <Route path="/clasico" element={<Clasico />} />
        <Route path="/coincidencias" element={<CoincidenciasPagina />} />
        <Route path="/como-funciona" element={<ComoFuncionaPagina />} />
        <Route path="/exposicion" element={<ExposicionPagina />} />
        <Route path="*" element={<Inicio />} />
      </Routes>
    </Suspense>
  );
}
