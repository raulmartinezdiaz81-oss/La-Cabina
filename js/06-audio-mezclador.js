/* ================= Audio ================= */
let AC = null, masterGain = null, samplerGain = null, recDest = null;
let compNode = null, normalGain = null, splitGain = null, cueBus = null, cueSrcGain = null,
    masterTapGain = null, phonesGain = null, masterStreamDest = null, cueStreamDest = null;
let fxInput = null, fxWetEco = null, fxWetVerb = null, fxDelay = null;
const noiseBufCache = {};
function noiseBuffer() {
  if (!noiseBufCache.buf) {
    const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBufCache.buf = b;
  }
  return noiseBufCache.buf;
}
function ensureAudio() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return AC; }
  AC = new (window.AudioContext || window.webkitAudioContext)();
  const comp = AC.createDynamicsCompressor();
  comp.threshold.value = -8; comp.ratio.value = 8; comp.attack.value = .004; comp.release.value = .18;
  compNode = comp;
  /* Salida normal (altavoces, estéreo) */
  normalGain = AC.createGain(); comp.connect(normalGain); normalGain.connect(AC.destination);
  /* Bus de preescucha: lo que marcan los botones Preescucha A/B.
     Va antes del volumen del canal y del fundido cruzado, como en la mesa real. */
  cueBus = AC.createGain();
  cueSrcGain = AC.createGain(); cueSrcGain.connect(cueBus);
  masterTapGain = AC.createGain(); masterTapGain.gain.value = 0;
  comp.connect(masterTapGain); masterTapGain.connect(cueBus); /* mezcla general en cascos */
  phonesGain = AC.createGain(); cueBus.connect(phonesGain);
  /* Preescucha dividida: izquierdo = preescucha (mono), derecho = mezcla (mono) */
  const mono = () => { const g = AC.createGain(); g.channelCount = 1;
    g.channelCountMode = "explicit"; g.channelInterpretation = "speakers"; return g; };
  const merger = AC.createChannelMerger(2);
  const cueMono = mono(); phonesGain.connect(cueMono); cueMono.connect(merger, 0, 0);
  const masterMono = mono(); comp.connect(masterMono); masterMono.connect(merger, 0, 1);
  splitGain = AC.createGain(); splitGain.gain.value = 0;
  merger.connect(splitGain); splitGain.connect(AC.destination);
  /* Dos salidas: flujos para mandarlos a dispositivos distintos con setSinkId */
  masterStreamDest = AC.createMediaStreamDestination(); comp.connect(masterStreamDest);
  cueStreamDest = AC.createMediaStreamDestination(); phonesGain.connect(cueStreamDest);
  masterGain = AC.createGain(); masterGain.connect(comp);
  recDest = AC.createMediaStreamDestination(); masterGain.connect(recDest);
  samplerGain = AC.createGain(); samplerGain.gain.value = .9; samplerGain.connect(masterGain);
  /* FX: eco + reverb en paralelo */
  fxInput = AC.createGain();
  fxDelay = AC.createDelay(2); fxDelay.delayTime.value = .36;
  const fb = AC.createGain(); fb.gain.value = .42;
  const fbFilter = AC.createBiquadFilter(); fbFilter.type = "lowpass"; fbFilter.frequency.value = 3200;
  fxWetEco = AC.createGain(); fxWetEco.gain.value = .85;
  fxInput.connect(fxDelay); fxDelay.connect(fbFilter); fbFilter.connect(fb); fb.connect(fxDelay);
  fxDelay.connect(fxWetEco); fxWetEco.connect(masterGain);
  const verb = AC.createConvolver();
  const irLen = Math.floor(AC.sampleRate * 1.9), ir = AC.createBuffer(2, irLen, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch);
    for (let i = 0; i < irLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6); }
  verb.buffer = ir;
  fxWetVerb = AC.createGain(); fxWetVerb.gain.value = 0;
  fxInput.connect(verb); verb.connect(fxWetVerb); fxWetVerb.connect(masterGain);
  Object.values(decks).forEach(initDeckNodes);
  applyMixer(); applyFx(); applyPhones(); applyCueMode();
  return AC;
}
function bufferFromPcm(pcm) {
  const b = AC.createBuffer(2, pcm.L.length, SR);
  b.copyToChannel(pcm.L, 0); b.copyToChannel(pcm.R, 1);
  return b;
}
function initDeckNodes(d) {
  const n = d.nodes;
  n.input = AC.createGain();
  n.trim = AC.createGain();
  n.low = AC.createBiquadFilter(); n.low.type = "lowshelf"; n.low.frequency.value = 180;
  n.mid = AC.createBiquadFilter(); n.mid.type = "peaking"; n.mid.frequency.value = 1000; n.mid.Q.value = .9;
  n.high = AC.createBiquadFilter(); n.high.type = "highshelf"; n.high.frequency.value = 4200;
  n.filter = AC.createBiquadFilter(); n.filter.type = "lowpass"; n.filter.frequency.value = 20000; n.filter.Q.value = .7;
  n.fader = AC.createGain();
  n.xf = AC.createGain();
  n.analyser = AC.createAnalyser(); n.analyser.fftSize = 512;
  n.cueGain = AC.createGain(); n.cueGain.gain.value = 0;
  n.fxSend = AC.createGain(); n.fxSend.gain.value = 0;
  n.input.connect(n.trim); n.trim.connect(n.low); n.low.connect(n.mid); n.mid.connect(n.high);
  n.high.connect(n.filter); n.filter.connect(n.fader);
  n.fader.connect(n.xf); n.xf.connect(masterGain);
  n.fader.connect(n.analyser);
  n.filter.connect(n.cueGain); n.cueGain.connect(cueSrcGain);
  n.fader.connect(n.fxSend); n.fxSend.connect(fxInput);
  if (!d.buffer && d.pcm) d.buffer = bufferFromPcm(d.pcm);
  applyDeck(d);
}
function eqDb(v) { return v < 0 ? v * 26 : v * 6; }
function updateYtVolume(d) {
  if (!d.yt || !d.ytReady || !d.yt.setVolume) return;
  const xfGain = (d.id === "a" ? Math.cos((mixer.xf + 1) * Math.PI / 4) : Math.sin((mixer.xf + 1) * Math.PI / 4)) * 1.12;
  const trimGain = d.trim < 0 ? 1 + d.trim * .92 : 1 + d.trim;
  const vol = clamp(Math.pow(d.fader, 1.6) * 1.12 * xfGain * Math.pow(mixer.master, 1.5) * 1.25 * trimGain, 0, 1);
  try { d.yt.setVolume(Math.round(vol * 100)); if (vol < .01) d.yt.mute(); else d.yt.unMute(); } catch (e) {}
}
function applyDeck(d) {
  updateYtVolume(d);
  if (!AC || !d.nodes.trim) return;
  const n = d.nodes, t = AC.currentTime;
  n.trim.gain.setTargetAtTime(d.trim < 0 ? 1 + d.trim * .92 : 1 + d.trim, t, .02);
  n.low.gain.setTargetAtTime(eqDb(d.eq.low), t, .02);
  n.mid.gain.setTargetAtTime(eqDb(d.eq.mid), t, .02);
  n.high.gain.setTargetAtTime(eqDb(d.eq.hi), t, .02);
  if (Math.abs(d.filter) < .03) { n.filter.type = "lowpass"; n.filter.frequency.setTargetAtTime(20000, t, .02); }
  else if (d.filter < 0) { n.filter.type = "lowpass";
    n.filter.frequency.setTargetAtTime(20000 * Math.pow(70 / 20000, -d.filter), t, .02); }
  else { n.filter.type = "highpass";
    n.filter.frequency.setTargetAtTime(20 * Math.pow(7000 / 20, d.filter), t, .02); }
  n.fader.gain.setTargetAtTime(Math.pow(d.fader, 1.6) * 1.12, t, .02);
  n.cueGain.gain.setTargetAtTime(d.cueMon ? .9 : 0, t, .02);
  applyXf();
}
function applyXf() {
  Object.values(decks).forEach(updateYtVolume);
  if (!AC) return;
  const x = mixer.xf, t = AC.currentTime;
  if (decks.a.nodes.xf) decks.a.nodes.xf.gain.setTargetAtTime(Math.cos((x + 1) * Math.PI / 4) * 1.12, t, .015);
  if (decks.b.nodes.xf) decks.b.nodes.xf.gain.setTargetAtTime(Math.sin((x + 1) * Math.PI / 4) * 1.12, t, .015);
}
function applyMixer() {
  Object.values(decks).forEach(updateYtVolume);
  if (!AC) return;
  masterGain.gain.setTargetAtTime(Math.pow(mixer.master, 1.5) * 1.25, AC.currentTime, .02);
  Object.values(decks).forEach(applyDeck);
}
function applyFx() {
  if (!AC) return;
  const t = AC.currentTime;
  fxWetEco.gain.setTargetAtTime(mixer.fxType === "eco" ? .85 : 0, t, .03);
  fxWetVerb.gain.setTargetAtTime(mixer.fxType === "reverb" ? 1.1 : 0, t, .03);
  const ref = decks.a.playing ? decks.a : decks.b;
  fxDelay.delayTime.setTargetAtTime(60 / (effBpm(ref) || 124) * .75, t, .05);
  Object.values(decks).forEach(d => {
    const assigned = mixer.fxAssign === "ambos" || mixer.fxAssign === d.id;
    if (d.nodes.fxSend) d.nodes.fxSend.gain.setTargetAtTime(mixer.fxOn && assigned ? mixer.fxDepth : 0, t, .03);
  });
}

