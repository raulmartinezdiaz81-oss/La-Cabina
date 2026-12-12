/* ================= Mesa ajustada exacta a la pantalla =================
   Horizontal es el modo natural de la mesa (y el de la app instalada):
   al girar el móvil, en pantalla completa o en la aplicación instalada,
   la mesa plato-mezclador-plato se escala para caber EXACTA en la
   pantalla, sin deslizar y sin controles cortados. El botón
   «Mesa horizontal» la fuerza también si el navegador no gira la página,
   y «Vista normal» vuelve a la vista con explicaciones. */
const mesaBtn = $("#mesaBtn"), musicaBtn = $("#musicaBtn"), libCerrarBtn = $("#libCerrar");
let mesaManual = null; /* null = automático, true/false = lo que pidió el usuario */
const esHorizontal = () => window.innerWidth >= window.innerHeight;
const esInstalada = () =>
  window.matchMedia("(display-mode: fullscreen)").matches ||
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;
function debeAjustarMesa() {
  if (mesaManual !== null) return mesaManual;
  if (!esHorizontal()) return false;
  /* Teléfono girado, app instalada o pantalla completa: ajuste exacto. */
  return window.innerHeight <= 620 || esInstalada() || !!document.fullscreenElement;
}
function cerrarMusica() {
  document.body.classList.remove("mostrar-musica");
  musicaBtn.setAttribute("aria-pressed", "false");
  libCerrarBtn.hidden = true;
}
function ajustarMesaForzada() {
  const stage = $("#mesaStage"), wrap = $(".wrap");
  const activa = debeAjustarMesa();
  document.body.classList.toggle("mesa-forzada", activa);
  mesaBtn.classList.toggle("on", activa);
  mesaBtn.setAttribute("aria-pressed", activa ? "true" : "false");
  mesaBtn.textContent = activa ? "⇄ Vista normal" : "⇄ Mesa horizontal";
  musicaBtn.hidden = !activa || !esHorizontal();
  if (!activa) {
    cerrarMusica();
    document.body.classList.remove("mesa-vertical");
    wrap.style.height = "";
    Object.values(decks).forEach(d => d.dirtyWave = true);
    return;
  }
  /* Al abrir la app instalada, visualViewport puede dar 0 un instante:
     se cae a innerWidth/innerHeight y nunca se escala a 0 (mesa invisible). */
  const vv = window.visualViewport;
  const ancho = (vv && vv.width > 0) ? vv.width : (window.innerWidth || 960);
  const alto = (vv && vv.height > 0) ? vv.height : (window.innerHeight || 480);
  const vertical = !esHorizontal();
  document.body.classList.toggle("mesa-vertical", vertical);
  if (vertical) cerrarMusica();
  /* La mesa se dibuja a 960px de diseño; su alto real manda en la escala. */
  const altoMesa = stage.offsetHeight || 480;
  const escalaBruta = vertical
    ? ancho / 960
    : Math.min(ancho / 960, alto / altoMesa);
  const escala = Math.min(1.5, Math.max(0.2,
    Number.isFinite(escalaBruta) && escalaBruta > 0 ? escalaBruta : 0.4));
  document.body.style.setProperty("--mesa-scale", escala);
  wrap.style.height = vertical ? (altoMesa * escala) + "px" : "";
  Object.values(decks).forEach(d => d.dirtyWave = true);
}
mesaBtn.addEventListener("click", () => {
  mesaManual = !document.body.classList.contains("mesa-forzada");
  ajustarMesaForzada();
  toast(mesaManual
    ? (esHorizontal()
        ? "Mesa horizontal: plato A, mezclador y plato B ajustados a tu pantalla"
        : "Mesa horizontal en vertical: gira el móvil y se ajustará exacta a tu pantalla")
    : "Vista normal");
});
$("#salirMesaBtn").addEventListener("click", () => {
  mesaManual = false;
  ajustarMesaForzada();
  toast("Vista normal");
});
musicaBtn.addEventListener("click", () => {
  const mostrar = !document.body.classList.contains("mostrar-musica");
  document.body.classList.toggle("mostrar-musica", mostrar);
  musicaBtn.setAttribute("aria-pressed", mostrar ? "true" : "false");
  libCerrarBtn.hidden = !mostrar;
});
libCerrarBtn.addEventListener("click", cerrarMusica);
window.addEventListener("resize", ajustarMesaForzada);
window.addEventListener("orientationchange", () => setTimeout(ajustarMesaForzada, 80));
if (window.visualViewport) window.visualViewport.addEventListener("resize", ajustarMesaForzada);
["(display-mode: fullscreen)", "(display-mode: standalone)"].forEach(q => {
  const mq = window.matchMedia(q);
  if (mq.addEventListener) mq.addEventListener("change", ajustarMesaForzada);
});

/* ================= Pantalla completa en horizontal ================= */
const fullBtn = $("#fullBtn");
function refrescarFullBtn() {
  const enCompleta = !!document.fullscreenElement;
  fullBtn.classList.toggle("on", enCompleta);
  fullBtn.setAttribute("aria-pressed", enCompleta ? "true" : "false");
  fullBtn.textContent = enCompleta ? "⛶ Salir de pantalla completa" : "⛶ Pantalla completa";
}
fullBtn.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    if (screen.orientation && screen.orientation.lock) {
      try { await screen.orientation.lock("landscape"); } catch (e) { /* gira a mano */ }
    }
    mesaManual = null;
    ajustarMesaForzada();
    if (!esHorizontal()) toast("Pantalla completa: gira el móvil a horizontal y la mesa se ajusta sola");
  } catch (e) {
    toast("Este navegador no deja pantalla completa aquí: instala La Cabina o gira el móvil a horizontal");
  }
});
document.addEventListener("fullscreenchange", () => {
  refrescarFullBtn();
  setTimeout(ajustarMesaForzada, 60);
});
refrescarFullBtn();

/* ================= Instalar La Cabina (PWA) ================= */
const installBtn = $("#installBtn"), instalarAyuda = $("#instalarAyuda"),
      instalarAhoraBtn = $("#instalarAhoraBtn");
let avisoInstalacion = null; /* evento beforeinstallprompt guardado */
function refrescarInstallBtn() {
  /* Ya instalada (abierta desde su icono): no hace falta el botón. */
  installBtn.hidden = esInstalada();
}
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  avisoInstalacion = e;
  refrescarInstallBtn();
});
window.addEventListener("appinstalled", () => {
  avisoInstalacion = null;
  instalarAyuda.hidden = true;
  refrescarInstallBtn();
  toast("La Cabina instalada: ábrela desde su icono y gira el móvil a horizontal");
});
async function pedirInstalacion() {
  if (!avisoInstalacion) return false;
  const aviso = avisoInstalacion;
  avisoInstalacion = null;
  aviso.prompt();
  try {
    const eleccion = await aviso.userChoice;
    if (eleccion && eleccion.outcome === "accepted") {
      instalarAyuda.hidden = true;
      toast("Instalando La Cabina…");
      return true;
    }
    toast("Instalación cancelada; puedes instalarla cuando quieras con «Instalar La Cabina»");
  } catch (e) { /* el navegador ya lo ha gestionado */ }
  return true;
}
installBtn.addEventListener("click", async () => {
  if (await pedirInstalacion()) return;
  /* Sin aviso del navegador: explicación en castellano para Android. */
  instalarAhoraBtn.hidden = !avisoInstalacion;
  instalarAyuda.hidden = false;
});
instalarAhoraBtn.addEventListener("click", pedirInstalacion);
$("#instalarCerrarBtn").addEventListener("click", () => { instalarAyuda.hidden = true; });
instalarAyuda.addEventListener("click", e => {
  if (e.target === instalarAyuda) instalarAyuda.hidden = true;
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { instalarAyuda.hidden = true; cerrarMusica(); }
});
refrescarInstallBtn();
if (esInstalada()) {
  setTimeout(() => toast("La Cabina instalada: gira a horizontal y la mesa se ajusta exacta a tu pantalla"), 600);
  /* Reajustes tras el arranque instalado, por si las medidas llegan tarde. */
  [120, 350, 800, 1600].forEach(ms => setTimeout(ajustarMesaForzada, ms));
}

/* ================= Compartir La Cabina =================
   Desde la aplicación instalada (y en navegadores compatibles) abre la
   hoja de compartir del móvil: WhatsApp, correo, etc., con el enlace
   público para que quien lo reciba la abra y se la instale. Si el
   navegador no ofrece compartir, o falla, se copia el enlace y se
   avisa con «Enlace copiado». Si el usuario cancela la hoja de
   compartir (AbortError) no se hace nada, en silencio. */
const URL_CABINA = "https://raulmartinezdiaz81-oss.github.io/La-Cabina/";
async function copiarEnlaceCabina() {
  try {
    await navigator.clipboard.writeText(URL_CABINA);
    return true;
  } catch (e) { /* sin permiso de portapapeles: método clásico */ }
  try {
    const area = document.createElement("textarea");
    area.value = URL_CABINA;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch (e) { return false; }
}
$("#compartirBtn").addEventListener("click", async () => {
  const datos = {
    title: "La Cabina",
    text: "Te comparto La Cabina 🎧 Mi mesa de DJ para el móvil: mezcla tu música descargada o enlaces de YouTube y Spotify en dos bandejas, con marcas rápidas y preescucha en cascos. Ábrela, gírala a horizontal e instálatela como aplicación:",
    url: URL_CABINA
  };
  if (navigator.share && (!navigator.canShare || navigator.canShare(datos))) {
    try {
      await navigator.share(datos);
      return;
    } catch (e) {
      if (e && e.name === "AbortError") return; /* canceló: nada, en silencio */
      /* otro fallo: se cae a copiar el enlace */
    }
  }
  if (await copiarEnlaceCabina()) {
    toast("Enlace copiado: pégalo en WhatsApp o donde quieras compartir La Cabina");
  } else {
    toast("Copia este enlace para compartir La Cabina: " + URL_CABINA);
  }
});

/* ================= Service worker: uso sin conexión =================
   Se busca primero sw.js junto a index.html (ámbito de toda la app, como
   al publicarla en la web) y, si no está ahí, assets/sw.js. Si el
   navegador o el marco donde se abre no permite service workers, la
   mesa sigue funcionando igual, solo sin la copia sin conexión. */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js")
      .catch(() => navigator.serviceWorker.register("assets/sw.js"))
      .then(registro => {
        if (!registro) return;
        registro.addEventListener("updatefound", () => {
          const nuevo = registro.installing;
          if (!nuevo) return;
          nuevo.addEventListener("statechange", () => {
            if (nuevo.state === "installed" && navigator.serviceWorker.controller) {
              toast("Nueva versión de La Cabina lista: cierra y vuelve a abrir para usarla");
            }
          });
        });
      })
      .catch(() => { /* sin service worker: la mesa funciona igual */ });
  });
}

buildDOM();
wireDeck(decks.a);
wireDeck(decks.b);
wireMixer();
wireRecorder();
wireLibrary();
ajustarMesaForzada();
[120, 350, 800].forEach(ms => setTimeout(ajustarMesaForzada, ms));
window.addEventListener("load", () => setTimeout(ajustarMesaForzada, 60));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarMesaForzada);
requestAnimationFrame(frame);
