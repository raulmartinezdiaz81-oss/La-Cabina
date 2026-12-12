/* ================= Forma de onda ================= */
function drawWave(d) {
  const c = d.els.wave, ctx = c.getContext("2d");
  const w = c.clientWidth, h = c.clientHeight;
  if (!w) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const p = posOf(d), frac = p / d.dur;
  const color = d.id === "a" ? "#ff8c1a" : "#35b6ff";
  if (d.loop.on) { ctx.fillStyle = "rgba(57,211,83,.16)";
    ctx.fillRect(d.loop.start / d.dur * w, 0, (d.loop.end - d.loop.start) / d.dur * w, h); }
  /* rejilla de tiempos, como en el programa de la mesa real */
  if (d.bpm > 0 && d.dur > 0) {
    const tiempo = 60 / d.bpm, paso = d.dur > 70 ? tiempo * 4 : tiempo;
    for (let t = 0, i = 0; t < d.dur; t += paso, i++) {
      const esCompas = d.dur > 70 || i % 4 === 0;
      ctx.fillStyle = esCompas ? "rgba(255,255,255,.30)" : "rgba(255,255,255,.10)";
      ctx.fillRect(t / d.dur * w, esCompas ? 0 : 5, 1, esCompas ? h : h - 10);
    }
  }
  const n = d.peaks.length, bw = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * bw, amp = Math.max(.04, d.peaks[i]) * (h / 2 - 3);
    ctx.fillStyle = (i / n) <= frac ? color : "rgba(190,190,200,.42)";
    ctx.fillRect(x, h / 2 - amp, Math.max(1, bw - .6), amp * 2);
  }
  ctx.fillStyle = "#fff"; ctx.fillRect(frac * w - 1, 0, 2, h);
  ctx.fillStyle = "#ffb35c"; ctx.fillRect(d.cuePoint / d.dur * w - 1, 0, 2, 9);
  d.hotCues.forEach((hc, i) => { if (hc != null) { const x = hc / d.dur * w;
    ctx.fillStyle = PAD_COLORS[i]; ctx.fillRect(x - 1, h - 13, 2, 13);
    ctx.fillRect(x - 6, h - 13, 12, 11);
    ctx.fillStyle = "#0c0c0e"; ctx.font = "bold 9px Barlow, sans-serif";
    ctx.textAlign = "center"; ctx.fillText(String(i + 1), x, h - 4); } });
}

