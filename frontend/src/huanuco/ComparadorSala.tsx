import { useEffect, useState } from "react";
import ComparatorPanel from "./ComparatorPanel";
import { cargarDatosHuanuco, cuerdasCrudas, referencia } from "./datos";
import type { CuerdaCruda, ReferenciaHuanuco } from "./tipos";
import "./estilos-originales.css";
import "./ajustes.css";

// El comparador cuerda a cuerda dentro del cajón de la sala: baja la referencia y las cuerdas crudas del registro.
export default function ComparadorSala({ clave, kh }: { clave: string; kh: string }) {
  const [datos, setDatos] = useState<{ ref: ReferenciaHuanuco; cuerdas: CuerdaCruda[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    Promise.all([cargarDatosHuanuco(), cuerdasCrudas(clave)])
      .then(([, r]) => { if (vivo) setDatos({ ref: referencia, cuerdas: r.cords }); })
      .catch((e: Error) => { if (vivo) setError(e.message.includes("404") ? "Este registro no tiene cuerdas en el corpus Medium." : "No se pudo cargar la comparación."); });
    return () => { vivo = false; };
  }, [clave]);
  if (error) return <p className="note">{error}</p>;
  if (!datos) return <p className="note">Cargando comparación…</p>;
  return <div className="pg-huanuco"><ComparatorPanel reference={datos.ref} candidateCords={datos.cuerdas} khId={kh} /></div>;
}
