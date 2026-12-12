/* ================= Cableado ================= */
const xfCtlHolder = {};
function wireDeck(d) {
  const root = $("#deck-" + d.id), lane = $(`[data-lane="${d.id}"]`);
  d.els = { root, lane,
    demo: $("[data-el=demo]", root), file: $("[data-el=file]", root), load: $("[data-el=load]", root),
    jog: $("[data-el=jog]", root), platter: $("[data-el=platter]", root), jogBpm: $("[data-el=jogBpm]", root),
    tempoVal: $("[data-el=tempoVal]", root), play: $("[data-el=play]", root), cue: $("[data-el=cue]", root),
    sync: $("[data-el=sync]", root), pads: $("[data-el=pads]", root), padHint: $("[data-el=padHint]", root),
    cueCap: $("[data-el=cueCap]", root),
    wave: $("[data-el=wave]", lane), title: $("[data-el=title]", lane),
    bpm: $("[data-el=bpm]", lane), time: $("[data-el=time]", lane),
    ytUrl: $("[data-el=ytUrl]", root), ytLoad: $("[data-el=ytLoad]", root),
    ytBox: $("[data-el=ytBox]", root), ytPlayer: $("[data-el=ytPlayer]", root),
    spUrl: $("[data-el=spUrl]", root), spLoad: $("[data-el=spLoad]", root),
    spBox: $("[data-el=spBox]", root), spPlayer: $("[data-el=spPlayer]", root) };
  d.els.demo.value = d.demoId;
  d.els.demo.addEventListener("change", () => { ensureAudio(); loadDemo(d, d.els.demo.value); });
  d.els.load.addEventListener("click", () => d.els.file.click());
  d.els.ytLoad.addEventListener("click", () => loadYouTube(d, d.els.ytUrl.value));
  d.els.ytUrl.addEventListener("keydown", e => { if (e.key === "Enter") loadYouTube(d, d.els.ytUrl.value); });
  d.els.spLoad.addEventListener("click", () => loadSpotify(d, d.els.spUrl.value));
  d.els.spUrl.addEventListener("keydown", e => { if (e.key === "Enter") loadSpotify(d, d.els.spUrl.value); });
  d.els.file.addEventListener("change", () => { loadFile(d, d.els.file.files[0]); d.els.file.value = ""; });
  ["dragenter", "dragover"].forEach(ev => root.addEventListener(ev, e => { e.preventDefault(); root.classList.add("drop"); }));
  ["dragleave", "drop"].forEach(ev => root.addEventListener(ev, e => { e.preventDefault(); root.classList.remove("drop"); }));
  root.addEventListener("drop", e => { const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) loadFile(d, f); });

  d.tempoCtl = makeFader($("[data-fader=tempo]", root), { min: -16, max: 16, value: 0, invert: true, reset: 0, detent: 0,
    onChange: v => setTempo(d, v) });

  d.els.play.addEventListener("click", () => { ensureAudio(); d.playing ? pause(d) : play(d); });
  /* CUE: sonando → vuelve al cue y pausa. En pausa → marca cue y preescucha mientras se mantiene. */
  let cuePreview = false;
  d.els.cue.addEventListener("pointerdown", e => {
    e.preventDefault(); ensureAudio();
    try { d.els.cue.setPointerCapture(e.pointerId); } catch (err) {}
    if (d.playing) { pause(d, true); seek(d, d.cuePoint);
      toast(`De vuelta a la marca principal (${fmtTime(d.cuePoint)}, bandeja ${d.id.toUpperCase()})`); }
    else {
      const p = posOf(d), esNueva = Math.abs(p - d.cuePoint) > .05;
      if (esNueva) { d.cuePoint = p; updateCueLabel(d); d.dirtyWave = true;
        toast(`Marca principal puesta en ${fmtTime(p)} (bandeja ${d.id.toUpperCase()}). Mantén MARCA para escuchar desde ahí.`); }
      cuePreview = true; d.els.cue.classList.add("on"); seek(d, d.cuePoint); play(d, true);
    }
  });
  const cueUp = () => { if (cuePreview) { cuePreview = false; d.els.cue.classList.remove("on");
    pause(d, true); seek(d, d.cuePoint); } };
  d.els.cue.addEventListener("pointerup", cueUp);
  d.els.cue.addEventListener("pointercancel", cueUp);
  d.els.cue.addEventListener("contextmenu", e => e.preventDefault());

  d.els.sync.addEventListener("click", () => {
    ensureAudio();
    if (d.sp) { toast("La sincronización no se puede aplicar a Spotify; carga tu música descargada para sincronizar"); return; }
    if (d.yt) { toast("La sincronización no se puede aplicar a YouTube; carga tu música descargada para sincronizar"); return; }
    if (!other(d).bpm) { toast("La otra bandeja es " + (other(d).sp ? "Spotify" : "YouTube") + ": no hay ritmo (PPM) que seguir"); return; }
    const o = other(d), target = effBpm(o);
    const pct = clamp((target / d.bpm - 1) * 100, -16, 16);
    d.tempoCtl.set(pct, false); setTempo(d, pct, true);
    d.sync = true;
    if (o.playing) { /* alinea la fase del tiempo */
      const beatDur = 60 / d.bpm, oPhase = (posOf(o) / (60 / o.bpm)) % 1;
      const p = posOf(d), base = Math.floor(p / beatDur) * beatDur;
      seek(d, base + oPhase * beatDur);
    }
    refreshTransport(d);
    toast(`Bandeja ${d.id.toUpperCase()} sincronizada → ${effBpm(d).toFixed(1)} PPM`);
  });

  $$("[data-loop]", root).forEach(b => b.addEventListener("click", () => {
    ensureAudio(); const v = b.dataset.loop;
    if (v === "in") { d.loop.pendingIn = posOf(d); refreshLoopUI(d); toast("Inicio del bucle marcado"); }
    else if (v === "out") { const p = posOf(d);
      if (d.loop.pendingIn != null && p > d.loop.pendingIn) setLoop(d, d.loop.pendingIn, p, 0);
      else toast("Primero marca el inicio del bucle"); }
    else if (v === "exit") exitLoop(d);
    else beatLoop(d, parseFloat(v));
  }));
  $$("[data-jump]", root).forEach(b => b.addEventListener("click", () => {
    ensureAudio(); seek(d, posOf(d) + parseFloat(b.dataset.jump) * 60 / (d.bpm || 120)); }));
  $$("[data-padmode]", root).forEach(b => b.addEventListener("click", () => {
    d.padMode = b.dataset.padmode; renderPads(d); }));

  const bend = (el, factor) => {
    const on = e => { e.preventDefault(); ensureAudio(); rebase(d); d.bend = factor;
      if (d.source) d.source.playbackRate.setTargetAtTime(rateOf(d), AC.currentTime, .01); };
    const off = () => { rebase(d); d.bend = 1;
      if (d.source && AC) d.source.playbackRate.setTargetAtTime(rateOf(d), AC.currentTime, .01); };
    el.addEventListener("pointerdown", on); el.addEventListener("pointerup", off);
    el.addEventListener("pointercancel", off); el.addEventListener("pointerleave", off);
  };
  bend($("[data-el=bendDown]", root), .94);
  bend($("[data-el=bendUp]", root), 1.06);

  /* Plato: arrastrar = rayar / buscar, con inercia al soltar */
  const jog = d.els.jog;
  let jogPid = null, lastAngle = 0, wasPlaying = false, lastGrain = 0, moved = 0;
  let velAngular = 0, ultimoMov = 0, inercia = 0;
  const angleOf = e => { const r = jog.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
  const grano = (velocidad) => {
    const now = performance.now();
    if (!AC || !d.buffer || now - lastGrain < 34) return;
    lastGrain = now;
    const g = AC.createBufferSource(); g.buffer = d.buffer;
    g.playbackRate.value = clamp(Math.abs(velocidad), .25, 2.6);
    const gn = AC.createGain(); gn.gain.value = .8;
    g.connect(gn); gn.connect(d.nodes.input);
    try { g.start(0, clamp(d.pos, 0, d.dur - .05), .07); } catch (err) {}
  };
  jog.addEventListener("pointerdown", e => {
    ensureAudio(); jogPid = e.pointerId; jog.setPointerCapture(jogPid);
    cancelAnimationFrame(inercia); cancelAnimationFrame(d.bendAnim); d.bend = 1;
    clearTimeout(d.brakeTimer); d.braking = false;
    jog.classList.add("pressed");
    lastAngle = angleOf(e); moved = 0; velAngular = 0; ultimoMov = performance.now();
    wasPlaying = d.playing && !d.yt && !d.sp;
    if (wasPlaying) { d.pos = posOf(d); d.scrubbing = true; stopSource(d); }
    else if (!d.yt && !d.sp) d.pos = posOf(d);
    e.preventDefault();
  });
  jog.addEventListener("pointermove", e => {
    if (e.pointerId !== jogPid) return;
    const a = angleOf(e); let da = a - lastAngle;
    if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
    lastAngle = a; moved += Math.abs(da);
    const ahora = performance.now(), dt = Math.max(1, ahora - ultimoMov) / 1000;
    ultimoMov = ahora;
    velAngular = velAngular * .68 + (da / dt) * .32;
    const deltaSec = da / (2 * Math.PI) * 1.8;
    if (d.sp) { avisoSpotifyLimitado(d); return; }
    if (d.yt) { seek(d, posOf(d) + deltaSec * 3); return; }
    d.pos = ((d.pos + deltaSec) % d.dur + d.dur) % d.dur;
    d.dirtyWave = true;
    if (Math.abs(deltaSec) > .004) grano(deltaSec * 14);
  });
  const jogEnd = e => {
    if (e.pointerId !== jogPid) return; jogPid = null;
    jog.classList.remove("pressed");
    if (performance.now() - ultimoMov > 90) velAngular = 0;
    const velNormal = 2 * Math.PI / 1.8; /* una vuelta cada 1,8 s, como el plato real */
    if (wasPlaying) {
      d.scrubbing = false; d.playing = true;
      /* al soltar, el plato vuelve a su velocidad desde la que llevaba la mano */
      d.bend = clamp(velAngular / velNormal, .04, 2.4);
      startSource(d, d.pos);
      const t0 = performance.now(), bend0 = d.bend;
      const recupera = () => {
        if (!d.playing || d.scrubbing) { d.bend = 1; return; }
        const k = Math.min(1, (performance.now() - t0) / 460);
        rebase(d);
        d.bend = bend0 + (1 - bend0) * (1 - Math.pow(1 - k, 3));
        if (d.source && AC) d.source.playbackRate.setTargetAtTime(rateOf(d), AC.currentTime, .015);
        if (k < 1) d.bendAnim = requestAnimationFrame(recupera); else d.bend = 1;
      };
      d.bendAnim = requestAnimationFrame(recupera);
      refreshTransport(d);
    } else if (!d.yt && !d.sp && Math.abs(velAngular) > 1.1) {
      /* en pausa, un impulso deja el plato girando hasta pararse solo */
      let vel = velAngular, antes = performance.now();
      const gira = () => {
        const ahora = performance.now(), dt = Math.min(.05, (ahora - antes) / 1000);
        antes = ahora;
        const deltaSec = vel / (2 * Math.PI) * 1.8 * dt;
        d.pos = ((d.pos + deltaSec) % d.dur + d.dur) % d.dur;
        d.dirtyWave = true;
        grano(vel / velNormal);
        vel *= Math.exp(-dt * 1.7);
        if (Math.abs(vel) > .18 && jogPid == null && !d.playing) inercia = requestAnimationFrame(gira);
      };
      inercia = requestAnimationFrame(gira);
    }
    wasPlaying = false;
  };
  jog.addEventListener("pointerup", jogEnd); jog.addEventListener("pointercancel", jogEnd);
  jog.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { seek(d, posOf(d) + 60 / d.bpm); e.preventDefault(); }
    if (e.key === "ArrowLeft") { seek(d, posOf(d) - 60 / d.bpm); e.preventDefault(); }
  });

  /* Onda: tocar / arrastrar para buscar */
  const wave = d.els.wave; let wavePid = null;
  const waveSeek = e => { const r = wave.getBoundingClientRect();
    seek(d, clamp((e.clientX - r.left) / r.width, 0, 1) * d.dur); };
  wave.addEventListener("pointerdown", e => { ensureAudio(); wavePid = e.pointerId;
    wave.setPointerCapture(wavePid); waveSeek(e); e.preventDefault(); });
  wave.addEventListener("pointermove", e => { if (e.pointerId === wavePid) waveSeek(e); });
  const waveEnd = e => { if (e.pointerId === wavePid) wavePid = null; };
  wave.addEventListener("pointerup", waveEnd); wave.addEventListener("pointercancel", waveEnd);

  refreshHead(d); renderPads(d); refreshTransport(d); refreshLoopUI(d);
  d.els.tempoVal.textContent = "+0.0%";
}
function wireMixer() {
  const mix = $("#mixer");
  ["a", "b"].forEach(id => {
    const d = decks[id], chan = $(`[data-chan="${id}"]`, mix);
    const knob = (name, get, set) => makeKnob($(`[data-knob="${name}"]`, chan),
      { min: -1, max: 1, value: 0, reset: 0, detent: 0, onChange: v => { set(v); ensureAudio(); applyDeck(d); } });
    knob("trim", () => d.trim, v => d.trim = v);
    knob("hi", () => d.eq.hi, v => d.eq.hi = v);
    knob("mid", () => d.eq.mid, v => d.eq.mid = v);
    knob("low", () => d.eq.low, v => d.eq.low = v);
    knob("filter", () => d.filter, v => d.filter = v);
    makeFader($("[data-fader=chan]", chan), { min: 0, max: 1, value: d.fader,
      onChange: v => { d.fader = v; applyDeck(d); } });
    const cueMon = $("[data-el=cueMon]", chan);
    cueMon.addEventListener("click", () => {
      ensureAudio(); d.cueMon = !d.cueMon;
      cueMon.classList.toggle("on", d.cueMon);
      cueMon.setAttribute("aria-pressed", d.cueMon ? "true" : "false");
      applyDeck(d);
      if (!d.cueMon) { toast(`Preescucha bandeja ${id.toUpperCase()} apagada`); return; }
      if (d.yt || d.sp) {
        toast((d.sp ? "Spotify" : "YouTube") + " no se puede mandar a los cascos: suena por la salida general. La preescucha separada va con tu música descargada.");
        return;
      }
      if (mixer.cueMode === "normal") setCueMode("split");
      else toast(mixer.cueMode === "split"
        ? `Preescucha bandeja ${id.toUpperCase()} en el oído izquierdo; la mezcla sigue en el derecho`
        : `Preescucha bandeja ${id.toUpperCase()} en tus cascos; la mezcla sale por los altavoces`);
    });
  });
  makeKnob($("[data-knob=master]", mix), { min: 0, max: 1, value: mixer.master, reset: .8,
    onChange: v => { mixer.master = v; applyMixer(); } });
  makeKnob($("[data-knob=phones]", mix), { min: 0, max: 1, value: mixer.phones, reset: .7,
    onChange: v => { mixer.phones = v; ensureAudio(); applyPhones(); } });
  makeKnob($("[data-knob=phonesmix]", mix), { min: -1, max: 1, value: mixer.phonesMix, reset: -1, detent: 0,
    onChange: v => { mixer.phonesMix = v; ensureAudio(); applyPhones(); } });
  $$("[data-cuemode]", mix).forEach(b => b.addEventListener("click", () => setCueMode(b.dataset.cuemode)));
  $("[data-el=findOutputs]", mix).addEventListener("click", () => refreshOutputs(outputsSearched));
  $("[data-el=sinkMaster]", mix).addEventListener("change", e => {
    mixer.masterSink = e.target.value;
    if (mixer.cueMode === "dual") setCueMode("dual");
  });
  $("[data-el=sinkCue]", mix).addEventListener("change", e => {
    mixer.cueSink = e.target.value;
    if (mixer.cueMode === "dual") setCueMode("dual");
  });
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener)
    navigator.mediaDevices.addEventListener("devicechange", () => { if (outputsSearched) refreshOutputs(false); });
  refreshCueModeUI();
  phonesStatus(sinkSupported()
    ? "Para empezar en el móvil: ponte los cascos, marca <b>Preescucha</b> en la bandeja que preparas y se activa sola la <b>dividida</b> (izquierdo preescucha, derecho mezcla). Si tienes dos salidas, pulsa «Buscar salidas de audio» y usa <b>Dos salidas</b>."
    : "Este navegador no permite elegir salidas de audio, así que aquí la preescucha va <b>dividida en cascos</b>: izquierdo la bandeja que preparas, derecho la mezcla. Para separar altavoces y cascos de verdad hace falta un ordenador con tarjeta externa o una controladora real, y un navegador que deje elegir salida.");
  makeKnob($("[data-knob=fxdepth]", mix), { min: 0, max: 1, value: mixer.fxDepth, reset: .55,
    onChange: v => { mixer.fxDepth = v; applyFx(); } });
  xfCtlHolder.ctl = makeFader($("[data-fader=xf]", mix), { min: -1, max: 1, value: 0, reset: 0, detent: 0,
    onChange: v => { mixer.xf = v; applyXf(); } });
  const fxBtns = $$("[data-fx]", mix);
  const refreshFx = () => { fxBtns.forEach(b => b.classList.toggle("on", b.dataset.fx === mixer.fxType));
    $("[data-el=fxOn]", mix).classList.toggle("on", mixer.fxOn);
    $("[data-el=fxAssign]", mix).textContent = "Efecto: " + (mixer.fxAssign === "ambos" ? "Ambos" : mixer.fxAssign.toUpperCase()); };
  fxBtns.forEach(b => b.addEventListener("click", () => { ensureAudio();
    mixer.fxType = b.dataset.fx; if (!mixer.fxOn) mixer.fxOn = true; refreshFx(); applyFx(); }));
  $("[data-el=fxOn]", mix).addEventListener("click", () => { ensureAudio();
    mixer.fxOn = !mixer.fxOn; refreshFx(); applyFx();
    toast(mixer.fxOn ? `Efecto ${mixer.fxType === "eco" ? "Eco" : "Reverberación"} activado` : "Efecto apagado"); });
  $("[data-el=fxAssign]", mix).addEventListener("click", () => { ensureAudio();
    mixer.fxAssign = mixer.fxAssign === "ambos" ? "a" : mixer.fxAssign === "a" ? "b" : "ambos";
    refreshFx(); applyFx(); });
  refreshFx();
}
