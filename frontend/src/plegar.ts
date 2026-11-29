// Secciones plegables de las páginas de lectura (antes en plataforma/assets/comun.js):
// cada <section> con <h2> queda con el título visible y el contenido a un clic.
export function plegarSecciones(raiz: HTMLElement, abiertas: string[]): () => void {
  const abiertasSet = new Set(abiertas.filter(Boolean));
  const secs = [...raiz.querySelectorAll<HTMLElement>("main section")].filter((s) => s.querySelector(":scope > h2"));
  const setOpen = (sec: HTMLElement, open: boolean) => {
    sec.classList.toggle("abierta", open);
    sec.querySelector(":scope > h2 > button")?.setAttribute("aria-expanded", String(open));
    const p = sec.querySelector<HTMLElement>(":scope > .pliegue");
    if (p) p.hidden = !open;
    if (open) window.dispatchEvent(new Event("resize"));
  };
  secs.forEach((sec, i) => {
    if (sec.classList.contains("plegable")) return;
    const h = sec.querySelector(":scope > h2")!;
    const body = document.createElement("div");
    body.className = "pliegue"; body.id = (sec.id || "sec" + i) + "-pliegue";
    while (h.nextSibling) body.appendChild(h.nextSibling);
    sec.appendChild(body);
    const b = document.createElement("button");
    b.type = "button"; b.className = "pliegue-btn"; b.setAttribute("aria-controls", body.id);
    while (h.firstChild) b.appendChild(h.firstChild);
    h.appendChild(b);
    sec.classList.add("plegable");
    b.addEventListener("click", () => setOpen(sec, !sec.classList.contains("abierta")));
    setOpen(sec, abiertasSet.has(sec.id) || (!!location.hash && sec.id === location.hash.slice(1)));
  });
  const openHash = () => {
    const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const sec = t && (t.closest(".plegable") as HTMLElement | null);
    if (sec) { setOpen(sec, true); t.scrollIntoView(); }
  };
  const onClick = (e: Event) => { const a = (e.target as HTMLElement).closest('a[href^="#"]'); if (a) setTimeout(openHash, 0); };
  const buscadores = [...raiz.querySelectorAll<HTMLInputElement>('main input[type="search"]')];
  const onInput = (e: Event) => { if ((e.target as HTMLInputElement).value.trim()) secs.forEach((s) => setOpen(s, true)); };
  window.addEventListener("hashchange", openHash);
  raiz.addEventListener("click", onClick);
  buscadores.forEach((i) => i.addEventListener("input", onInput));
  openHash();
  return () => { window.removeEventListener("hashchange", openHash); raiz.removeEventListener("click", onClick); buscadores.forEach((i) => i.removeEventListener("input", onInput)); };
}
