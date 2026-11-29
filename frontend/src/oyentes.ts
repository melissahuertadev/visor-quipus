// Oyentes globales con fecha de vencimiento: los scripts portados de las páginas estáticas escuchan en
// document y window; al salir de la página (desmontar la ruta) se quitan todos con un solo abort().
export function escuchar(objetivo: Document | Window, signal: AbortSignal) {
  return {
    addEventListener(tipo: string, fn: EventListenerOrEventListenerObject, opciones?: boolean | AddEventListenerOptions) {
      const o = typeof opciones === "object" ? opciones : { capture: !!opciones };
      objetivo.addEventListener(tipo, fn, { ...o, signal });
    },
  };
}
