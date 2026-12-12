/* ================= UI: refrescos ================= */
function refreshTransport(d) {
  d.els.play.classList.toggle("on", d.playing);
  d.els.play.textContent = d.playing ? "❚❚" : "▶";
  d.els.sync.classList.toggle("on", d.sync);
}
function refreshLoopUI(d) {
  $$("[data-loop]", d.els.root).forEach(b => {
    const v = b.dataset.loop;
    b.classList.toggle("on", (d.loop.on && String(d.loop.beats) === v) ||
      (v === "in" && d.loop.pendingIn != null) || (v === "exit" && d.loop.on));
  });
  if (d.padMode === "loop") renderPads(d);
}
function updateCueLabel(d) {
  if (d.els && d.els.cueCap) d.els.cueCap.textContent = "Marca " + fmtTime(d.cuePoint);
}
function refreshHead(d) {
  updateCueLabel(d);
  d.els.title.textContent = d.title;
  d.els.demo.value = d.demoId || "";
  d.dirtyWave = true;
}
const LOOP_PADS = [.25, .5, 1, 2, 4, 8, 16, 0];
function renderPads(d) {
  $$("[data-padmode]", d.els.root).forEach(b => b.classList.toggle("on", b.dataset.padmode === d.padMode));
  const box = d.els.pads;
  /* Las almohadillas se crean una sola vez y luego solo se actualizan:
     recrearlas al tocar destruía el botón pulsado, se perdía el pointerup
     que cancela el temporizador de pulsación larga y la marca recién
     guardada se borraba sola a los 620 ms. */
  if (box.children.length !== 8) {
    box.innerHTML = "";
    for (let i = 0; i < 8; i++) {
      const pad = document.createElement("button");
      pad.type = "button"; pad.className = "pad";
      let longTimer = 0, lastPointer = 0;
      const cancelLong = () => { clearTimeout(longTimer); lastPointer = Date.now(); };
      pad.addEventListener("pointerdown", e => {
        e.preventDefault(); ensureAudio(); lastPointer = Date.now();
        try { pad.setPointerCapture(e.pointerId); } catch (err) {}
        pad.classList.add("flash"); setTimeout(() => pad.classList.remove("flash"), 130);
        if (d.padMode === "hot" && d.hotCues[i] != null) {
          longTimer = setTimeout(() => {
            if (d.hotCues[i] != null) { d.hotCues[i] = null; renderPads(d); d.dirtyWave = true;
              toast(`Marca rápida ${i + 1} borrada (bandeja ${d.id.toUpperCase()})`); }
          }, 620);
        }
        pressPad(d, i);
      });
      pad.addEventListener("pointerup", cancelLong);
      pad.addEventListener("pointercancel", cancelLong);
      pad.addEventListener("contextmenu", e => e.preventDefault());
      /* Teclado (Intro/Espacio): el clic llega sin pointerdown previo */
      pad.addEventListener("click", () => {
        if (Date.now() - lastPointer < 600) return;
        ensureAudio(); pressPad(d, i);
      });
      box.appendChild(pad);
    }
  }
  for (let i = 0; i < 8; i++) {
    const pad = box.children[i];
    pad.classList.remove("set"); pad.style.borderColor = ""; pad.style.background = "";
    if (d.padMode === "hot") {
      const set = d.hotCues[i] != null;
      pad.innerHTML = `MARCA ${i + 1}<small>${set ? fmtTime(d.hotCues[i]) + " · salta y suena" : "vacía · toca para marcar"}</small>`;
      pad.setAttribute("aria-label", set
        ? `Marca rápida ${i + 1} en ${fmtTime(d.hotCues[i])}: toca para saltar y sonar, mantén pulsada para borrar`
        : `Marca rápida ${i + 1} vacía: toca para guardar el punto actual`);
      if (set) { pad.classList.add("set"); pad.style.borderColor = PAD_COLORS[i];
        pad.style.background = `linear-gradient(180deg, ${PAD_COLORS[i]}55, #17171c)`; }
    } else if (d.padMode === "sampler") {
      pad.innerHTML = `${SAMPLE_NAMES[i]}<small>sonido</small>`;
      pad.style.borderColor = PAD_COLORS[i];
      pad.setAttribute("aria-label", "Sonido " + SAMPLE_NAMES[i]);
    } else {
      const beats = LOOP_PADS[i];
      pad.innerHTML = beats ? `${beats < 1 ? "1/" + (1 / beats) : beats}<small>bucle</small>` : `Salir<small>bucle</small>`;
      pad.setAttribute("aria-label", beats ? `Bucle de ${beats} tiempos` : "Salir del bucle");
      if (d.loop.on && d.loop.beats === beats) { pad.classList.add("set");
        pad.style.borderColor = "#39d353"; pad.style.background = "linear-gradient(180deg,#39d35355,#17171c)"; }
    }
  }
  if (d.els.padHint) {
    d.els.padHint.innerHTML = d.padMode === "hot"
      ? "<b>Marcas rápidas:</b> con el tema sonando, toca una almohadilla vacía en el momento que quieras guardar. Tócala otra vez y salta a ese punto sonando. Manténla pulsada para borrarla."
      : d.padMode === "sampler"
      ? "<b>Sonidos:</b> toca una almohadilla para lanzar el efecto."
      : "<b>Bucle:</b> toca un número para repetir ese trozo; «Salir» lo quita.";
  }
}
function pressPad(d, i) {
  if (d.padMode === "hot") {
    if (d.hotCues[i] == null) {
      d.hotCues[i] = posOf(d); renderPads(d); d.dirtyWave = true;
      toast(`Marca ${i + 1} guardada en ${fmtTime(d.hotCues[i])} (bandeja ${d.id.toUpperCase()}). Tócala otra vez para saltar ahí.`);
    } else {
      seek(d, d.hotCues[i]);
      if (!d.playing) play(d, true); /* como en la mesa real: la marca suena al tocarla */
    }
  } else if (d.padMode === "sampler") playSample(i);
  else { const beats = LOOP_PADS[i]; if (beats) beatLoop(d, beats); else exitLoop(d); }
}

