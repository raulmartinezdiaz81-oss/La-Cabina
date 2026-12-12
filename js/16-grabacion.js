/* ================= Grabación de la mezcla ================= */
let recorder = null, recChunks = [], recStart = 0, recTimer = 0;
function wireRecorder() {
  const btn = $("#recBtn"), lbl = $("#recLbl"), link = $("#recLink");
  btn.addEventListener("click", () => {
    ensureAudio();
    if (recorder && recorder.state === "recording") { recorder.stop(); return; }
    if (typeof MediaRecorder === "undefined") { toast("Este navegador no permite grabar"); return; }
    recChunks = [];
    recorder = new MediaRecorder(recDest.stream);
    recorder.ondataavailable = e => { if (e.data.size) recChunks.push(e.data); };
    recorder.onstop = () => {
      clearInterval(recTimer); btn.classList.remove("recording"); lbl.textContent = "Grabar mezcla";
      const blob = new Blob(recChunks, { type: recorder.mimeType || "audio/webm" });
      link.href = URL.createObjectURL(blob); link.hidden = false;
      toast("Grabación lista para descargar");
    };
    recorder.start(); recStart = Date.now();
    btn.classList.add("recording"); link.hidden = true;
    recTimer = setInterval(() => { lbl.textContent = "Grabando " + fmtTime((Date.now() - recStart) / 1000) + " · parar"; }, 500);
    lbl.textContent = "Grabando 0:00 · parar";
    const externos = Object.values(decks).filter(d => (d.yt || d.sp) && d.playing)
      .map(d => d.sp ? "Spotify" : "YouTube");
    toast(externos.length
      ? "Grabando… ojo: " + externos.join(" y ") + " no entra en la grabación"
      : "Grabando la mezcla…");
  });
}
