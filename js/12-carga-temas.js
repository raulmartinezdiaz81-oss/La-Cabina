/* ================= Carga de temas ================= */
function estimateBpm(buffer) {
  try {
    const ch = buffer.getChannelData(0), sr = buffer.sampleRate;
    const hop = Math.floor(sr * .01), frames = Math.min(6000, Math.floor(ch.length / hop));
    const env = new Float32Array(frames); let prev = 0;
    for (let i = 0; i < frames; i++) {
      let e = 0; const s = i * hop;
      for (let j = 0; j < hop; j += 4) e += Math.abs(ch[s + j] || 0);
      env[i] = Math.max(0, e - prev); prev = e;
    }
    let best = 0, bestLag = 50;
    for (let lag = 33; lag <= 86; lag++) { /* 70–180 BPM */
      let sum = 0;
      for (let i = 0; i + lag < frames; i++) sum += env[i] * env[i + lag];
      if (sum > best) { best = sum; bestLag = lag; }
    }
    let bpm = 6000 / bestLag;
    while (bpm < 90) bpm *= 2; while (bpm > 160) bpm /= 2;
    return Math.round(bpm * 10) / 10;
  } catch (e) { return 124; }
}
async function loadFile(d, file) {
  if (!file) return;
  ensureAudio();
  toast("Cargando «" + file.name + "»…");
  try {
    const buf = await AC.decodeAudioData(await file.arrayBuffer());
    const wasPlaying = d.playing;
    if (wasPlaying) pause(d, true);
    clearYt(d); clearSpotify(d);
    d.buffer = buf; d.pcm = null; d.demoId = "";
    d.title = file.name.replace(/\.[^.]+$/, "");
    d.dur = buf.duration; d.pos = 0; d.cuePoint = 0;
    d.hotCues = new Array(8).fill(null);
    d.loop = { on: false, start: 0, end: 0, beats: 0, pendingIn: null };
    d.peaks = peaksOf(buf.getChannelData(0), buf.numberOfChannels > 1 ? buf.getChannelData(1) : null, 560);
    d.bpm = estimateBpm(buf);
    refreshHead(d); renderPads(d); refreshLoopUI(d);
    toast(`Bandeja ${d.id.toUpperCase()}: ${d.title} · ≈${d.bpm} PPM`);
  } catch (e) { toast("No se pudo leer ese archivo de audio"); }
}
function loadDemo(d, demoId) {
  const demo = DEMOS.find(x => x.id === demoId); if (!demo) return;
  const wasPlaying = d.playing;
  if (wasPlaying) pause(d, true);
  clearYt(d); clearSpotify(d);
  d.demoId = demoId; d.title = demo.title; d.bpm = demo.bpm;
  d.pcm = getDemo(demoId); d.buffer = AC ? bufferFromPcm(d.pcm) : null;
  d.dur = d.pcm.dur; d.pos = 0; d.cuePoint = 0;
  d.hotCues = new Array(8).fill(null);
  d.loop = { on: false, start: 0, end: 0, beats: 0, pendingIn: null };
  d.peaks = peaksOf(d.pcm.L, d.pcm.R, 560);
  refreshHead(d); renderPads(d); refreshLoopUI(d);
  if (wasPlaying) play(d);
}
