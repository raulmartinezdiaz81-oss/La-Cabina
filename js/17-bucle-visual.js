/* ================= Bucle visual ================= */
const meterState = { a: 0, b: 0 };
function frame() {
  Object.values(decks).forEach(d => {
    if (d.yt && d.ytReady) {
      try {
        d.ytPos = d.yt.getCurrentTime() || 0;
        const dd = d.yt.getDuration();
        if (dd && Math.abs(dd - d.dur) > 1) { d.dur = dd; d.dirtyWave = true; }
        if (d.loop.on && d.playing && d.ytPos >= d.loop.end) seek(d, d.loop.start);
      } catch (e) {}
    }
    const p = posOf(d);
    d.els.platter.style.transform = `rotate(${(p / 1.8 * 360) % 360}deg)`;
    d.els.jogBpm.textContent = d.sp ? "Spotify" : d.yt ? "Vídeo" : effBpm(d).toFixed(1).replace(".0", "");
    d.els.bpm.textContent = (d.yt || d.sp) ? "—" : effBpm(d).toFixed(1);
    d.els.time.textContent = fmtTime(p) + " / " + fmtTime(d.dur);
    d.els.cue.classList.toggle("at-cue", !d.playing && Math.abs(p - d.cuePoint) < .06);
    if (d.playing || d.scrubbing || d.dirtyWave) { drawWave(d); d.dirtyWave = false; }
    /* medidor */
    let level = 0;
    if ((d.yt || d.sp) && d.playing) level = (.42 + .22 * Math.abs(Math.sin(performance.now() / 270))) * d.fader;
    else if (AC && d.nodes.analyser && d.playing) {
      const arr = new Uint8Array(d.nodes.analyser.fftSize);
      d.nodes.analyser.getByteTimeDomainData(arr);
      let sum = 0; for (let i = 0; i < arr.length; i += 4) { const v = (arr[i] - 128) / 128; sum += v * v; }
      level = Math.min(1, Math.sqrt(sum / (arr.length / 4)) * 2.6);
    }
    meterState[d.id] = Math.max(level, meterState[d.id] * .86);
    const segs = $$(`[data-meter="${d.id}"] i`);
    const lit = Math.round(meterState[d.id] * segs.length);
    segs.forEach((s, i) => s.classList.toggle("lit", i < lit));
  });
  requestAnimationFrame(frame);
}
