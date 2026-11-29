// Tipos de la animación del emblema (vendor/tejido.js, la misma de plataforma/assets/marca).
export interface ControlTejido { detener(): void; reiniciar(): void }
declare global {
  interface Window { tejer: (svg: SVGSVGElement, opciones?: { loop?: boolean; duracion?: number; pausa?: number }) => ControlTejido }
  interface SVGSVGElement { _tejido?: ControlTejido }
}
