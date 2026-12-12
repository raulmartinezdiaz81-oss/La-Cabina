/* ================= Sampler ================= */
function playSample(i) {
  ensureAudio();
  const t = AC.currentTime, out = samplerGain;
  const osc = (type, f0, f1, d, g) => { const o = AC.createOscillator(), gn = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(gn); gn.connect(out); o.start(t); o.stop(t + d + .05); };
  const noise = (d, g, fType, f0, f1) => { const s = AC.createBufferSource(); s.buffer = noiseBuffer(); s.loop = true;
    const f = AC.createBiquadFilter(); f.type = fType; f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d);
    const gn = AC.createGain(); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(gn); gn.connect(out); s.start(t); s.stop(t + d + .05); };
  switch (i) {
    case 0: [466, 587, 698].forEach(f => osc("sawtooth", f, f * .99, .55, .12)); break;      /* bocina */
    case 1: { const o = AC.createOscillator(), gn = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
      o.type = "triangle"; o.frequency.value = 880; lfo.frequency.value = 2.2; lg.gain.value = 260;
      lfo.connect(lg); lg.connect(o.frequency); gn.gain.setValueAtTime(.22, t);
      gn.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(gn); gn.connect(out);
      o.start(t); lfo.start(t); o.stop(t + 1.15); lfo.stop(t + 1.15); break; }               /* sirena */
    case 2: noise(1.4, .3, "bandpass", 300, 6500); osc("sawtooth", 110, 880, 1.4, .06); break; /* subida */
    case 3: osc("sine", 130, 38, .7, .85); noise(.5, .35, "lowpass", 900, 120); break;        /* impacto */
    case 4: noise(.22, .55, "bandpass", 1500, 1200); break;                                   /* palmada */
    case 5: osc("sine", 155, 44, .34, .95); break;                                            /* bombo */
    case 6: osc("square", 1400, 180, .32, .14); break;                                        /* láser */
    case 7: osc("sawtooth", 300, 620, .18, .12); setTimeout(() => { if (AC) {
      const t2 = AC.currentTime, o = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.setValueAtTime(520, t2);
      o.frequency.exponentialRampToValueAtTime(340, t2 + .3);
      f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 2.5;
      gn.gain.setValueAtTime(.3, t2); gn.gain.exponentialRampToValueAtTime(.001, t2 + .34);
      o.connect(f); f.connect(gn); gn.connect(out); o.start(t2); o.stop(t2 + .4); } }, 170); break; /* ¡vamos! */
  }
}

