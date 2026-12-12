/* ================= Cascos / preescucha ================= */
const sinkSupported = () => typeof HTMLMediaElement !== "undefined" &&
  typeof HTMLMediaElement.prototype.setSinkId === "function";
function phonesStatus(html) {
  const el = $("[data-el=phonesStatus]");
  if (el) el.innerHTML = html;
}
function applyPhones() {
  if (!AC || !phonesGain) return;
  const t = AC.currentTime;
  phonesGain.gain.setTargetAtTime(Math.pow(mixer.phones, 1.4) * 1.15, t, .02);
  const ang = (mixer.phonesMix + 1) * Math.PI / 4; /* -1 solo preescucha, +1 solo mezcla */
  cueSrcGain.gain.setTargetAtTime(Math.cos(ang), t, .02);
  masterTapGain.gain.setTargetAtTime(Math.sin(ang) * .9, t, .02);
}
function refreshCueModeUI() {
  $$("[data-cuemode]").forEach(b => {
    b.classList.toggle("on", b.dataset.cuemode === mixer.cueMode);
    b.setAttribute("aria-pressed", b.dataset.cuemode === mixer.cueMode ? "true" : "false");
    if (b.dataset.cuemode === "dual") b.disabled = !sinkSupported();
  });
}
function stopDualOutputs() {
  ["masterOut", "cueOut"].forEach(name => {
    const el = $(`[data-el=${name}]`);
    if (el && !el.paused) el.pause();
  });
}
async function startDualOutputs() {
  const masterEl = $("[data-el=masterOut]"), cueEl = $("[data-el=cueOut]");
  if (!masterEl || !cueEl || !sinkSupported()) throw new Error("sin setSinkId");
  if (masterEl.srcObject !== masterStreamDest.stream) masterEl.srcObject = masterStreamDest.stream;
  if (cueEl.srcObject !== cueStreamDest.stream) cueEl.srcObject = cueStreamDest.stream;
  await masterEl.setSinkId(mixer.masterSink || "");
  await cueEl.setSinkId(mixer.cueSink || "");
  await masterEl.play(); await cueEl.play();
}
function applyCueMode() {
  refreshCueModeUI();
  if (!AC || !normalGain) return;
  const t = AC.currentTime;
  if (mixer.cueMode === "split") {
    stopDualOutputs();
    normalGain.gain.setTargetAtTime(0, t, .02);
    splitGain.gain.setTargetAtTime(1, t, .02);
  } else if (mixer.cueMode === "dual") {
    startDualOutputs().then(() => {
      if (mixer.cueMode !== "dual") { stopDualOutputs(); return; }
      normalGain.gain.setTargetAtTime(0, AC.currentTime, .02);
      splitGain.gain.setTargetAtTime(0, AC.currentTime, .02);
    }).catch(() => {
      toast("No se pudieron separar las salidas; te dejo la preescucha dividida en cascos");
      mixer.cueMode = "split"; applyCueMode();
    });
  } else {
    stopDualOutputs();
    normalGain.gain.setTargetAtTime(1, t, .02);
    splitGain.gain.setTargetAtTime(0, t, .02);
  }
}
function setCueMode(mode, silencioso) {
  ensureAudio();
  mixer.cueMode = mode;
  applyCueMode();
  if (silencioso) return;
  if (mode === "split") {
    phonesStatus("<b>Preescucha dividida activada.</b> Ponte los cascos: oído <b>izquierdo</b> = bandeja marcada con Preescucha, oído <b>derecho</b> = mezcla que oiría el público. Así se prepara el siguiente tema con una sola salida, como en el móvil.");
    toast("Cascos divididos: izquierdo preescucha, derecho mezcla");
  } else if (mode === "dual") {
    const misma = mixer.masterSink && mixer.masterSink === mixer.cueSink;
    phonesStatus(misma
      ? "<b>Ojo:</b> has elegido la misma salida para mezcla y cascos, así no se separan. Elige dos dispositivos distintos (por ejemplo altavoces y cascos USB, o la salida de cascos de una controladora)."
      : "<b>Dos salidas:</b> la mezcla general va a la salida elegida y la preescucha a la de cascos, como con una controladora real. Si no suena separado, pulsa «Buscar salidas de audio» y elige dos dispositivos distintos.");
    toast("Preescucha por la salida de cascos elegida");
  } else {
    phonesStatus("<b>Solo altavoces:</b> la preescucha no se oye aparte. Para preparar un tema en cascos activa <b>Dividida en cascos</b> (móvil, una salida) o <b>Dos salidas</b> (ordenador con tarjeta externa o controladora).");
    toast("Preescucha en cascos desactivada: solo altavoces");
  }
}
let outputsSearched = false;
async function refreshOutputs(pedirPermiso) {
  const selM = $("[data-el=sinkMaster]"), selC = $("[data-el=sinkCue]");
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    phonesStatus("Este navegador no deja listar salidas de audio. Con una sola salida usa <b>Dividida en cascos</b>; para separar de verdad hace falta un ordenador con tarjeta de sonido externa o una controladora real con salida de cascos.");
    return;
  }
  try {
    let devices = await navigator.mediaDevices.enumerateDevices();
    let outs = devices.filter(d => d.kind === "audiooutput");
    if (pedirPermiso && outs.some(d => !d.label) && navigator.mediaDevices.getUserMedia) {
      /* Los nombres se ocultan hasta dar permiso; se pide solo para poder elegir salida */
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(tr => tr.stop());
      devices = await navigator.mediaDevices.enumerateDevices();
      outs = devices.filter(d => d.kind === "audiooutput");
    }
    outputsSearched = true;
    const fill = (sel, current) => {
      sel.innerHTML = `<option value="">Predeterminada del sistema</option>` + outs.map((d, i) =>
        `<option value="${d.deviceId}">${(d.label || ("Salida " + (i + 1))).replace(/</g, "&lt;")}</option>`).join("");
      sel.value = current || "";
      if (sel.selectedIndex < 0) sel.selectedIndex = 0;
    };
    fill(selM, mixer.masterSink); fill(selC, mixer.cueSink);
    mixer.masterSink = selM.value; mixer.cueSink = selC.value;
    if (!sinkSupported()) {
      phonesStatus("Este navegador <b>no permite elegir dispositivo de salida</b> (pasa en muchos móviles), así que aquí solo va la <b>preescucha dividida</b> en cascos. La separación total necesita un ordenador con dos salidas —tarjeta de sonido externa o controladora real con salida de cascos— y un navegador que deje elegirlas, como Chrome.");
    } else if (outs.length <= 1) {
      phonesStatus("Solo se ve <b>una salida</b> de audio, así que de momento solo va la <b>preescucha dividida</b>. Conecta unos cascos USB, una tarjeta de sonido externa o una controladora y vuelve a buscar: entonces podrás mandar la mezcla a los altavoces y la preescucha a los cascos por separado.");
    } else if (outs.some(d => !d.label)) {
      phonesStatus(`Se ven <b>${outs.length} salidas</b>, pero el navegador oculta sus nombres. Pulsa otra vez «Buscar salidas» y acepta el permiso para verlos (no se graba nada, es solo para nombrar los dispositivos), o elige a ciegas Salida 1 / Salida 2 y prueba.`);
    } else {
      phonesStatus(`Se ven <b>${outs.length} salidas</b>. Elige una para la mezcla (altavoces) y otra distinta para los cascos, y activa <b>Dos salidas</b>.`);
    }
  } catch (e) {
    phonesStatus("No se pudieron listar las salidas (permiso denegado o navegador sin soporte). La <b>preescucha dividida</b> en cascos sigue funcionando con una sola salida.");
  }
}

