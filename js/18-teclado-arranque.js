/* ================= Teclado y arranque ================= */
document.addEventListener("keydown", e => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === "1") { ensureAudio(); decks.a.playing ? pause(decks.a) : play(decks.a); }
  else if (k === "2") { ensureAudio(); decks.b.playing ? pause(decks.b) : play(decks.b); }
  else if (k === "q") { ensureAudio(); const d = decks.a; if (d.playing) { pause(d, true); seek(d, d.cuePoint); } else play(d); }
  else if (k === "w") { ensureAudio(); const d = decks.b; if (d.playing) { pause(d, true); seek(d, d.cuePoint); } else play(d); }
  else if (e.key === "ArrowLeft" && xfCtlHolder.ctl) xfCtlHolder.ctl.set(clamp(mixer.xf - .12, -1, 1));
  else if (e.key === "ArrowRight" && xfCtlHolder.ctl) xfCtlHolder.ctl.set(clamp(mixer.xf + .12, -1, 1));
});
window.addEventListener("resize", () => Object.values(decks).forEach(d => d.dirtyWave = true));
document.addEventListener("pointerdown", e => {
  if (AC && AC.state === "suspended") AC.resume();
  if (navigator.vibrate && e.target.closest && e.target.closest("button")) navigator.vibrate(4);
}, true);

/* ================= Botón «Mesa horizontal» =================
   Fuerza la vista plato-mezclador-plato aunque al girar el móvil el
   navegador no declare horizontal. La mesa se escala para caber. */
const mesaBtn = $("#mesaBtn");
function ajustarMesaForzada() {
  const wrap = $(".wrap");
  if (!document.body.classList.contains("mesa-forzada")) { wrap.style.marginBottom = ""; return; }
  const escala = Math.min(1, window.innerWidth / 960);
  document.body.style.setProperty("--mesa-scale", escala);
  requestAnimationFrame(() => {
    wrap.style.marginBottom = (-wrap.offsetHeight * (1 - escala)) + "px";
    Object.values(decks).forEach(d => d.dirtyWave = true);
  });
}
mesaBtn.addEventListener("click", () => {
  const on = document.body.classList.toggle("mesa-forzada");
  mesaBtn.classList.toggle("on", on);
  mesaBtn.setAttribute("aria-pressed", on);
  mesaBtn.textContent = on ? "⇄ Vista normal" : "⇄ Mesa horizontal";
  ajustarMesaForzada();
  toast(on ? "Mesa horizontal: plato A, mezclador y plato B en una pantalla"
           : "Vista normal");
});
window.addEventListener("resize", ajustarMesaForzada);
window.addEventListener("orientationchange", () => setTimeout(ajustarMesaForzada, 80));

buildDOM();
wireDeck(decks.a);
wireDeck(decks.b);
wireMixer();
wireRecorder();
wireLibrary();
requestAnimationFrame(frame);
