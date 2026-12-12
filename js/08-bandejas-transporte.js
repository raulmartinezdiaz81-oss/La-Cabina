/* ================= Transporte de bandeja ================= */
function posOf(d) {
  if (d.sp) return clamp(d.spPos, 0, d.dur || 0);
  if (d.yt) return clamp(d.ytPos, 0, d.dur || 0);
  if (d.braking && AC) {
    const t = Math.min(d.brakeDur, AC.currentTime - d.brakeAt);
    const p = d.brakeFrom + d.brakeRate * (t - t * t / (2 * d.brakeDur));
    return ((p % d.dur) + d.dur) % d.dur;
  }
  if (!d.playing || d.scrubbing) return ((d.pos % d.dur) + d.dur) % d.dur;
  let p = d.startOffset + (AC.currentTime - d.startAt) * rateOf(d);
  if (d.loop.on && p >= d.loop.end) {
    const len = d.loop.end - d.loop.start;
    p = d.loop.start + ((p - d.loop.start) % len);
  } else p = ((p % d.dur) + d.dur) % d.dur;
  return p;
}
function stopSource(d) {
  if (d.source) { try { d.source.onended = null; d.source.stop(); } catch (e) {} d.source.disconnect(); d.source = null; }
}
function startSource(d, offset, arranqueVinilo) {
  ensureAudio();
  if (!d.buffer && d.pcm) d.buffer = bufferFromPcm(d.pcm);
  stopSource(d);
  const src = AC.createBufferSource();
  src.buffer = d.buffer; src.loop = true;
  src.loopStart = d.loop.on ? d.loop.start : 0;
  src.loopEnd = d.loop.on ? d.loop.end : d.dur;
  const destino = rateOf(d);
  if (arranqueVinilo) {
    src.playbackRate.setValueAtTime(.02, AC.currentTime);
    src.playbackRate.linearRampToValueAtTime(destino, AC.currentTime + .38);
  } else src.playbackRate.value = destino;
  src.connect(d.nodes.input);
  src.start(0, clamp(offset, 0, d.dur - .01));
  d.source = src;
  d.startAt = AC.currentTime;
  d.startOffset = arranqueVinilo ? offset - destino * .19 : offset;
}
function play(d, instantaneo) {
  ensureAudio();
  if (d.sp) { spotifyPlay(d); return; }
  if (d.yt) { if (d.ytReady) { try { d.yt.playVideo(); } catch (e) {} d.playing = true; refreshTransport(d); } return; }
  if (d.playing) return;
  clearTimeout(d.brakeTimer); d.braking = false;
  cancelAnimationFrame(d.bendAnim); d.bend = 1;
  d.pos = posOf(d);
  d.playing = true;
  startSource(d, d.pos, !instantaneo);
  refreshTransport(d); applyFx();
}
function pause(d, instantaneo) {
  if (d.sp) { spotifyPause(d); return; }
  if (d.yt) { if (d.ytReady) { try { d.yt.pauseVideo(); } catch (e) {} } d.playing = false; refreshTransport(d); return; }
  if (!d.playing) return;
  const desde = posOf(d), ritmo = rateOf(d);
  d.playing = false;
  cancelAnimationFrame(d.bendAnim); d.bend = 1;
  if (instantaneo || !d.source || !AC) {
    d.pos = desde; d.braking = false; stopSource(d);
  } else {
    d.braking = true; d.brakeFrom = desde; d.brakeRate = ritmo;
    d.brakeAt = AC.currentTime; d.brakeDur = .34;
    try {
      d.source.playbackRate.cancelScheduledValues(AC.currentTime);
      d.source.playbackRate.setValueAtTime(Math.max(.02, ritmo), AC.currentTime);
      d.source.playbackRate.linearRampToValueAtTime(.02, AC.currentTime + d.brakeDur);
    } catch (e) {}
    const fuente = d.source;
    clearTimeout(d.brakeTimer);
    d.brakeTimer = setTimeout(() => {
      if (d.source === fuente && !d.playing) { d.pos = posOf(d); d.braking = false; stopSource(d); d.dirtyWave = true; }
    }, d.brakeDur * 1000 + 30);
  }
  refreshTransport(d);
}
function seek(d, p) {
  if (d.sp) { avisoSpotifyLimitado(d); return; }
  if (d.yt) { p = clamp(p, 0, Math.max(0, d.dur - .3)); d.ytPos = p; d.pos = p;
    if (d.ytReady) { try { d.yt.seekTo(p, true); } catch (e) {} } d.dirtyWave = true; return; }
  p = ((p % d.dur) + d.dur) % d.dur;
  if (d.braking) { clearTimeout(d.brakeTimer); d.braking = false; if (!d.playing) stopSource(d); }
  d.pos = p;
  if (d.playing && !d.scrubbing) startSource(d, p);
  d.dirtyWave = true;
}
function rebase(d) { if (d.playing && !d.scrubbing) { d.pos = posOf(d); d.startOffset = d.pos; d.startAt = AC.currentTime; } }
let lastYtTempoToast = 0;
function setTempo(d, pct, fromSync) {
  if ((d.yt || d.sp) && Math.abs(pct) > .5 && Date.now() - lastYtTempoToast > 4000) {
    lastYtTempoToast = Date.now();
    toast(d.sp ? "En Spotify no se puede cambiar el tempo; con tu música descargada sí"
               : "En YouTube no se puede cambiar el tempo; con tu música descargada sí");
  }
  rebase(d);
  d.tempoPct = clamp(pct, -16, 16);
  if (d.source) d.source.playbackRate.setTargetAtTime(rateOf(d), AC.currentTime, .02);
  if (!fromSync && d.sync) { d.sync = false; refreshTransport(d); }
  d.els.tempoVal.textContent = (d.tempoPct >= 0 ? "+" : "") + d.tempoPct.toFixed(1) + "%";
  d.dirtyWave = true;
}
function setLoop(d, start, end, beats) {
  if (d.sp) { avisoSpotifyLimitado(d); return; }
  d.loop = { on: true, start, end, beats: beats || 0, pendingIn: null };
  const p = posOf(d);
  if (d.playing && (p < start || p >= end)) seek(d, start + ((p - start) % (end - start) + (end - start)) % (end - start));
  else if (d.source) { d.source.loopStart = start; d.source.loopEnd = end; rebase(d); d.startOffset = posOf(d); }
  refreshLoopUI(d); d.dirtyWave = true;
}
function exitLoop(d) {
  const p = posOf(d);
  d.loop.on = false; d.loop.beats = 0; d.loop.pendingIn = null;
  if (d.playing) { d.pos = p; startSource(d, p); }
  refreshLoopUI(d); d.dirtyWave = true;
}
function beatLoop(d, beats) {
  const beatDur = 60 / (d.bpm || 120), len = beatDur * beats, p = posOf(d);
  const start = Math.floor(p / Math.min(len, beatDur)) * Math.min(len, beatDur);
  setLoop(d, start, Math.min(d.dur, start + len), beats);
  toast(`Bucle de ${beats} tiempo${beats > 1 ? "s" : ""} en bandeja ${d.id.toUpperCase()}`);
}
