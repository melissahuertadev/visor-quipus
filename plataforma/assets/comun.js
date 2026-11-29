// Cabecera y pie comunes de la plataforma. Cada página pone <body data-pagina="inicio|explorador|...">.
(function () {
  const PAGES = [
    ["index.html", "inicio", "Inicio"],
    ["explorador.html", "explorador", "Sala de quipus"],
    ["validacion.html", "validacion", "¿Es casualidad?"],
    ["metodo.html", "metodo", "Método y datos"],
    ["procedencia.html", "procedencia", "Procedencia y ética"],
    ["glosario.html", "glosario", "Glosario"],
    ["presentacion.html", "presentacion", "Presentación"],
  ];
  // Tema noche por defecto (el mismo sistema del explorador); claro solo con data-theme="light".
  if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = "dark";
  // Tipografías del sistema de sala: Bricolage Grotesque (títulos en negrita) e Instrument Serif cursiva (subtítulos y metadatos).
  if (!document.querySelector('link[href*="Bricolage+Grotesque"]')) {
    const f = document.createElement("link"); f.rel = "stylesheet";
    f.href = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Instrument+Serif:ital@0;1&display=swap";
    document.head.appendChild(f);
  }
  const here = document.body.dataset.pagina;
  // Servidas por el backend en /p/: el inicio y la sala son las del frontend nuevo.
  if (location.pathname.startsWith("/p/")) { PAGES[0][0] = "/"; PAGES[1][0] = "/sala"; }
  // Emblema: la K de khipu, un cordón anudado a una cuerda colgante (assets/marca/emblema.svg); trazo en el acento.
  const logo = `<svg class="brand-emblema" width="26" height="26" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="var(--accent)" stroke-width="9.0" stroke-linecap="butt" stroke-linejoin="round"><path d="M36.00 7.00C36.00 7.33 36.00 8.31 36.00 8.96C36.00 9.61 36.00 10.27 36.00 10.92C36.00 11.57 36.00 12.23 36.00 12.88C36.00 13.53 36.00 14.19 36.00 14.84C36.00 15.49 36.00 16.15 36.00 16.80C36.00 17.45 36.00 18.11 36.00 18.76C36.00 19.41 36.00 20.07 36.00 20.72C36.00 21.37 36.00 22.03 36.00 22.68C36.00 23.33 36.00 23.99 36.00 24.64C36.00 25.29 36.00 25.95 36.00 26.60"/><path d="M36.00 39.02C36.00 39.69 36.00 40.35 36.00 41.02C36.00 41.69 36.00 42.35 36.00 43.02C36.00 43.68 36.00 44.35 36.00 45.02C36.00 45.68 36.00 46.35 36.00 47.02C36.00 47.68 36.00 48.35 36.00 49.02C36.00 49.68 36.00 50.35 36.00 51.02C36.00 51.68 36.00 52.35 36.00 53.01C36.00 53.68 36.00 54.35 36.00 55.01C36.00 55.68 36.00 56.35 36.00 57.01C36.00 57.68 36.00 58.35 36.00 59.01C36.00 59.68 36.00 60.35 36.00 61.01C36.00 61.68 36.00 62.34 36.00 63.01C36.00 63.68 36.00 64.34 36.00 65.01C36.00 65.68 36.00 66.34 36.00 67.01C36.00 67.68 36.00 68.34 36.00 69.01C36.00 69.68 36.00 70.34 36.00 71.01C36.00 71.67 36.00 72.34 36.00 73.01C36.00 73.67 36.00 74.34 36.00 75.01C36.00 75.67 36.00 76.34 36.00 77.01C36.00 77.67 36.00 78.34 36.00 79.01C36.00 79.67 36.00 80.34 36.00 81.00C36.00 81.67 36.00 82.34 36.00 83.00C36.00 83.67 36.00 84.34 36.00 85.00C36.00 85.67 36.00 86.34 36.00 87.00C36.00 87.67 36.00 88.34 36.00 89.00C36.00 89.67 36.00 90.33 36.00 91.00C36.00 91.67 36.00 92.67 36.00 93.00"/><path d="M88.00 7.00C87.80 7.26 87.21 8.06 86.81 8.58C86.42 9.11 86.02 9.64 85.63 10.17C85.23 10.69 84.83 11.22 84.44 11.75C84.04 12.28 83.65 12.80 83.25 13.33C82.86 13.86 82.46 14.39 82.06 14.91C81.67 15.44 81.27 15.97 80.88 16.50C80.48 17.03 80.09 17.55 79.69 18.08C79.29 18.61 78.90 19.14 78.50 19.66C78.11 20.19 77.71 20.72 77.31 21.24C76.92 21.77 76.52 22.30 76.12 22.83C75.73 23.35 75.33 23.88 74.93 24.41C74.53 24.93 74.14 25.46 73.74 25.99C73.35 26.51 72.95 27.04 72.55 27.57C72.16 28.10 71.76 28.63 71.37 29.15C70.98 29.68 70.58 30.21 70.19 30.74C69.80 31.27 69.41 31.81 69.02 32.34C68.63 32.87 68.25 33.41 67.86 33.94C67.48 34.48 67.09 35.02 66.71 35.55C66.33 36.09 65.94 36.62 65.56 37.16C65.17 37.70 64.79 38.23 64.40 38.77C64.01 39.30 63.62 39.83 63.23 40.36C62.84 40.89 62.44 41.42 62.04 41.94C61.65 42.47 61.25 43.00 60.85 43.53C60.46 44.05 60.07 44.59 59.68 45.12C59.29 45.65 58.89 46.18 58.50 46.70C58.10 47.23 57.70 47.75 57.29 48.27C56.88 48.79 56.46 49.30 56.03 49.80C55.60 50.30 55.17 50.79 54.71 51.27C54.26 51.75 53.79 52.21 53.31 52.67C52.84 53.13 52.35 53.58 51.86 54.02C51.37 54.46 50.87 54.89 50.36 55.31C49.85 55.72 49.33 56.13 48.80 56.53C48.28 56.92 47.74 57.30 47.19 57.67C46.64 58.03 46.08 58.38 45.51 58.71C44.94 59.04 44.36 59.36 43.77 59.66C43.18 59.96 42.59 60.25 41.99 60.53"/><path d="M29.68 63.24C29.02 63.23 28.36 63.20 27.70 63.15C27.04 63.09 26.38 63.01 25.73 62.91C25.08 62.81 24.42 62.68 23.78 62.52C23.14 62.36 22.51 62.18 21.88 61.96C21.26 61.74 20.64 61.49 20.04 61.21C19.44 60.94 18.85 60.64 18.27 60.32C17.69 60.00 17.13 59.65 16.58 59.28C16.04 58.90 15.50 58.50 15.00 58.08C14.50 57.65 14.02 57.19 13.58 56.70C13.14 56.20 12.74 55.67 12.38 55.12C12.02 54.57 11.69 53.98 11.40 53.39C11.11 52.80 10.85 52.18 10.64 51.56C10.43 50.93 10.24 50.29 10.13 49.64C10.01 48.99 9.93 48.32 9.95 47.67C9.98 47.02 10.10 46.35 10.28 45.72C10.46 45.09 10.75 44.48 11.06 43.89C11.36 43.31 11.73 42.75 12.11 42.21C12.49 41.68 12.91 41.16 13.35 40.67C13.79 40.17 14.25 39.69 14.74 39.24C15.22 38.80 15.73 38.37 16.26 37.98C16.79 37.58 17.35 37.23 17.92 36.89C18.49 36.56 19.08 36.25 19.68 35.97C20.27 35.68 20.88 35.42 21.50 35.17C22.11 34.93 22.73 34.70 23.36 34.50C23.99 34.29 24.62 34.10 25.26 33.93C25.90 33.76 26.55 33.61 27.20 33.48C27.84 33.35 28.50 33.23 29.15 33.14C29.81 33.04 30.46 32.97 31.12 32.91C31.78 32.85 32.44 32.80 33.10 32.78C33.76 32.76 34.43 32.75 35.09 32.77C35.75 32.79 36.41 32.83 37.07 32.89C37.73 32.96 38.38 33.05 39.03 33.17C39.68 33.28 40.33 33.43 40.97 33.60C41.61 33.77 42.24 33.96 42.87 34.17C43.50 34.38 44.12 34.62 44.73 34.87C45.34 35.12 45.94 35.39 46.54 35.68C47.14 35.97 47.72 36.27 48.30 36.60C48.88 36.92 49.45 37.26 50.00 37.63C50.55 37.99 51.08 38.38 51.61 38.79C52.13 39.19 52.63 39.62 53.13 40.06C53.62 40.50 54.10 40.96 54.57 41.43"/><path d="M62.48 51.55C62.84 52.12 63.19 52.68 63.54 53.25C63.88 53.81 64.24 54.38 64.58 54.95C64.92 55.52 65.25 56.10 65.58 56.67C65.91 57.25 66.24 57.83 66.56 58.42C66.88 59.00 67.19 59.58 67.50 60.17C67.82 60.76 68.13 61.35 68.43 61.94C68.74 62.53 69.04 63.12 69.34 63.71C69.65 64.31 69.95 64.90 70.25 65.49C70.54 66.09 70.84 66.68 71.14 67.28C71.43 67.87 71.73 68.47 72.02 69.07C72.31 69.67 72.60 70.27 72.89 70.87C73.17 71.47 73.46 72.07 73.74 72.67C74.02 73.27 74.30 73.88 74.58 74.48C74.85 75.09 75.13 75.69 75.40 76.30C75.67 76.91 75.93 77.52 76.20 78.13C76.46 78.74 76.73 79.35 76.98 79.96C77.24 80.58 77.50 81.19 77.75 81.81C78.00 82.42 78.24 83.04 78.48 83.66C78.72 84.28 78.96 84.90 79.19 85.53C79.43 86.15 79.66 86.77 79.90 87.40C80.13 88.02 80.36 88.64 80.59 89.27C80.82 89.89 81.06 90.51 81.29 91.13C81.53 91.76 81.88 92.69 82.00 93.00"/></g></svg>`;
  const head = document.createElement("header");
  head.className = "sitehead";
  head.innerHTML = `<div class="in"><a class="brand" href="${PAGES[0][0]}">${logo}<span class="b1">Buscador de</span> <span class="b2">Huánuco</span></a>
    <div class="head-acts">${here !== "explorador" ? `<a class="pill" href="${PAGES[1][0]}">Entrar a la sala <span aria-hidden="true">↗</span></a>` : ""}
    <button type="button" class="round menu-btn" aria-expanded="false" aria-controls="menu" aria-label="Menú"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg></button></div></div>`;
  const menu = document.createElement("nav");
  menu.id = "menu"; menu.className = "menu"; menu.hidden = true; menu.setAttribute("aria-label", "Secciones");
  menu.innerHTML = `<button type="button" class="round menu-x" aria-label="Cerrar menú">✕</button>
    <ol>${PAGES.map(([h, k, t], i) => `<li><a href="${h}"${k === here ? ' aria-current="page"' : ""}><i>0${i + 1}</i>${t}</a></li>`).join("")}</ol>
    <p class="menu-foot"><i>Binary Warmis · Hackatón Global del Quipu 2026</i></p>`;
  const toggle = (open) => { menu.hidden = !open; head.querySelector(".menu-btn").setAttribute("aria-expanded", String(open)); document.documentElement.classList.toggle("menu-on", open); if (open) menu.querySelector("a").focus(); };
  head.querySelector(".menu-btn").addEventListener("click", () => toggle(menu.hidden));
  menu.querySelector(".menu-x").addEventListener("click", () => toggle(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { toggle(false); head.querySelector(".menu-btn").focus(); } });
  document.body.prepend(menu);
  document.body.prepend(head);
  // Páginas de lectura: cada sección se pliega (título visible, contenido a un clic). <body data-plegar="id-abierta,...">.
  if (document.body.dataset.plegar !== undefined) {
    const abiertas = new Set((document.body.dataset.plegar || "").split(",").filter(Boolean));
    const secs = [...document.querySelectorAll("main section")].filter((sec) => sec.querySelector(":scope > h2"));
    const setOpen = (sec, open) => {
      sec.classList.toggle("abierta", open);
      sec.querySelector(":scope > h2 > button").setAttribute("aria-expanded", String(open));
      sec.querySelector(":scope > .pliegue").hidden = !open;
      if (open) window.dispatchEvent(new Event("resize"));
    };
    secs.forEach((sec, i) => {
      const h = sec.querySelector(":scope > h2");
      const body = document.createElement("div"); body.className = "pliegue"; body.id = (sec.id || "sec" + i) + "-pliegue";
      while (h.nextSibling) body.appendChild(h.nextSibling);
      sec.appendChild(body);
      const b = document.createElement("button"); b.type = "button"; b.className = "pliegue-btn"; b.setAttribute("aria-controls", body.id);
      while (h.firstChild) b.appendChild(h.firstChild);
      h.appendChild(b);
      sec.classList.add("plegable");
      b.addEventListener("click", () => setOpen(sec, !sec.classList.contains("abierta")));
      setOpen(sec, abiertas.has(sec.id) || (location.hash && sec.id === location.hash.slice(1)));
    });
    const openHash = () => { const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); const sec = t && t.closest(".plegable"); if (sec) { setOpen(sec, true); t.scrollIntoView(); } };
    window.addEventListener("hashchange", openHash);
    // Al buscar dentro de la página (p. ej. el glosario), se abren todas las secciones.
    document.querySelectorAll('main input[type="search"]').forEach((inp) => inp.addEventListener("input", () => { if (inp.value.trim()) secs.forEach((sec) => setOpen(sec, true)); }));
    document.addEventListener("click", (e) => { const a = e.target.closest('a[href^="#"]'); if (a) setTimeout(openHash, 0); });
  }
  if (!document.body.dataset.sinPie) {
    const foot = document.createElement("footer");
    foot.className = "sitefoot";
    foot.innerHTML = `<div class="in"><span>Binary Warmis · Hackatón Global del Quipu 2026</span><span>Datos: Open Quipu (OKR 2.1.0, MIT) · ficha QU1001 de Alejo Rojas · solo corpus oficial</span></div>`;
    document.body.append(foot);
  }
})();
