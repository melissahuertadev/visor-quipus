// Glosario: búsqueda en vivo sobre los términos (sin tildes ni mayúsculas).
import { porId } from "./comun";

export function iniciar() {
  const input = porId<HTMLInputElement>("q"), count = porId("qcount"), empty = porId("empty");
  const terms = [...document.querySelectorAll<HTMLElement>(".term")];
  const secs = [...document.querySelectorAll<HTMLElement>(".gsec")];
  const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  terms.forEach((t) => { t.dataset.txt = norm(t.textContent || ""); });
  function run() {
    const q = norm(input.value.trim());
    let n = 0;
    terms.forEach((t) => { const ok = !q || (t.dataset.txt || "").includes(q); t.hidden = !ok; if (ok) n++; });
    secs.forEach((s) => { s.hidden = !!q && !s.querySelector(".term:not([hidden])"); });
    count.textContent = q ? n + (n === 1 ? " término" : " términos") : terms.length + " términos";
    empty.hidden = n > 0;
  }
  input.addEventListener("input", run);
  run();
  return () => input.removeEventListener("input", run);
}
