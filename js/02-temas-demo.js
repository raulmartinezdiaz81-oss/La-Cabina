/* ================= Temas demo generados ================= */
const SR = 44100;
let seed = 22222;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; };
const mf = m => 440 * Math.pow(2, (m - 69) / 12);

function renderDemo(style, bpm) {
  const beat = 60 / bpm, dur = beat * 16, len = Math.floor(dur * SR);
  const L = new Float32Array(len), R = new Float32Array(len);
  seed = 987654;
  function put(t, d, fn, pan, gain) {
    const start = Math.floor(t * SR), n = Math.floor(d * SR);
    const gl = Math.cos((pan + 1) * Math.PI / 4) * gain, gr = Math.sin((pan + 1) * Math.PI / 4) * gain;
    for (let i = 0; i < n; i++) {
      const v = fn(i / SR); if (!v) continue;
      const idx = ((start + i) % len + len) % len;
      L[idx] += v * gl; R[idx] += v * gr;
    }
  }
  const kick = (t, g) => put(t, .3, x => Math.sin(2 * Math.PI * (45 + 105 * Math.exp(-x * 55)) * x) * Math.exp(-x * 13), 0, g || .95);
  const hat = (t, open, g, pan) => { let p = 0; put(t, open ? .32 : .06, x => { const w = rnd(); const v = w - p; p = w; return v * Math.exp(-x * (open ? 14 : 90)) * .5; }, pan || 0, g || .5); };
  const clap = (t, g) => { let p = 0; put(t, .28, x => { const w = rnd(); const v = (w - p * .6); p = w;
    const env = (x < .012 || (x > .02 && x < .034) || x > .045) ? Math.exp(-x * 16) : .15; return v * env * .55; }, 0, g || .7); };
  const snare = (t, g) => { let p = 0; put(t, .2, x => { const w = rnd(); const v = w - p * .5; p = w;
    return (v * .5 + Math.sin(2 * Math.PI * 190 * x) * .35) * Math.exp(-x * 22); }, 0, g || .75); };
  const bass = (t, midi, d, g) => { let lp = 0; const f = mf(midi);
    put(t, d, x => { const saw = 2 * ((f * x) % 1) - 1; lp += .16 * (saw - lp);
      return (lp * 1.5 + Math.sin(2 * Math.PI * f * x) * .55) * Math.min(1, x * 90) * Math.exp(-x * 2.2); }, 0, g || .62); };
  const pluck = (t, midi, d, g, pan) => { const f = mf(midi);
    put(t, d || .3, x => (Math.sin(2 * Math.PI * f * x) + .4 * Math.sin(4 * Math.PI * f * x)) * Math.exp(-x * 9) * .6, pan || 0, g || .5); };
  const stab = (t, midis, d, g) => midis.forEach((m, i) => { let lp = 0; const f = mf(m);
    put(t, d, x => { const saw = 2 * ((f * x) % 1) - 1; lp += .3 * (saw - lp);
      return lp * Math.exp(-x * 7) * .8; }, (i - (midis.length - 1) / 2) * .35, (g || .34) / midis.length * 2); });

  const step = beat / 4;
  for (let bar = 0; bar < 4; bar++) {
    const bt = bar * beat * 4;
    if (style === "house") {
      for (let b = 0; b < 4; b++) {
        kick(bt + b * beat);
        hat(bt + b * beat + beat / 2, true, .42);
        if (b % 2 === 1) clap(bt + b * beat);
      }
      for (let s = 0; s < 16; s++) if (s % 2 === 1) hat(bt + s * step, false, .16, s % 4 === 3 ? .3 : -.3);
      const bassLine = [33, -1, 33, -1, 36, -1, 33, -1, 33, -1, 33, -1, 38, -1, 36, -1];
      bassLine.forEach((m, s) => { if (m > 0) bass(bt + s * step, m + (bar === 3 ? 0 : 0), step * 1.9, .6); });
      if (bar % 2 === 0) { stab(bt + beat * 1.5, [57, 60, 64, 67], .34); stab(bt + beat * 3.5, [57, 60, 64], .3); }
      else { stab(bt + beat * .5, [55, 59, 62, 65], .3); stab(bt + beat * 2.5, [57, 60, 64, 67], .36); }
      if (bar === 3) for (let s = 12; s < 16; s++) snare(bt + s * step, .3 + (s - 12) * .12);
    } else if (style === "techno") {
      for (let b = 0; b < 4; b++) { kick(bt + b * beat, 1); hat(bt + b * beat + beat / 2, true, .5); }
      for (let s = 0; s < 16; s++) { hat(bt + s * step, false, s % 4 === 2 ? .3 : .13, (s % 2 ? .35 : -.35));
        bass(bt + s * step, 29, step * .95, s % 4 === 0 ? .18 : .5); }
      if (bar >= 1) { const arp = [57, 60, 64, 60, 57, 64, 67, 64];
        arp.forEach((m, i) => { if (i % 2 === 0 || bar === 3) pluck(bt + i * beat / 2, m, .22, .3, i % 2 ? .4 : -.4); }); }
      if (bar === 3) clap(bt + beat * 3.5, .5);
    } else if (style === "dembow") {
      [0, 3, 6, 8, 11, 14].forEach(s => kick(bt + s * step, .92));
      [4, 12].forEach(s => snare(bt + s * step, .8));
      [7, 15].forEach(s => hat(bt + s * step, false, .3));
      for (let s = 0; s < 16; s += 2) hat(bt + s * step, false, .12, s % 4 ? .3 : -.3);
      bass(bt, 31, beat * 1.4, .66); bass(bt + beat * 2, 31, beat * .9, .6);
      bass(bt + beat * 3, 34, beat * .9, .6);
      const mel = [62, -1, 65, 62, -1, 60, -1, 62];
      if (bar % 2 === 1) mel.forEach((m, i) => { if (m > 0) pluck(bt + i * beat / 2, m, .26, .42, i % 2 ? .3 : -.3); });
      else stab(bt + beat * 1.5, [55, 58, 62], .3, .3);
    } else { /* disco */
      for (let b = 0; b < 4; b++) { kick(bt + b * beat, .9); hat(bt + b * beat + beat / 2, true, .4);
        if (b % 2 === 1) snare(bt + b * beat, .65); }
      for (let s = 0; s < 16; s += 2) hat(bt + s * step, false, .2);
      const bl = [38, 38, 50, 38, 41, 41, 53, 41, 43, 43, 55, 43, 41, 40, 38, 36];
      bl.forEach((m, s) => bass(bt + s * step, m, step * .92, .5));
      if (bar % 2 === 0) { stab(bt + beat * .75, [62, 66, 69], .22, .3); stab(bt + beat * 2.75, [62, 66, 69, 73], .26, .3); }
      else { pluck(bt + beat * 1.5, 74, .3, .35, .3); pluck(bt + beat * 2, 71, .3, .35, -.3); pluck(bt + beat * 3, 69, .4, .38, 0); }
    }
  }
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const norm = peak > 0 ? .9 / peak : 1;
  for (let i = 0; i < len; i++) { L[i] *= norm; R[i] *= norm; }
  return { L, R, dur };
}

const DEMOS = [
  { id: "house",  title: "Ejemplo · Ritmo house",   bpm: 124 },
  { id: "techno", title: "Ejemplo · Tecno enérgico",   bpm: 128 },
  { id: "dembow", title: "Ejemplo · Dembow de fiesta",  bpm: 96 },
  { id: "disco",  title: "Ejemplo · Disco funk",     bpm: 112 }
];
const demoCache = {};
function getDemo(id) {
  if (!demoCache[id]) { const d = DEMOS.find(x => x.id === id); demoCache[id] = renderDemo(id, d.bpm); }
  return demoCache[id];
}
function peaksOf(L, R, n) {
  const peaks = new Float32Array(n), len = L.length, block = Math.max(1, Math.floor(len / n));
  for (let i = 0; i < n; i++) {
    let m = 0; const start = i * block;
    for (let j = 0; j < block; j += 7) { const v = Math.abs(L[start + j] || 0) + Math.abs(R ? (R[start + j] || 0) : 0); if (v > m) m = v; }
    peaks[i] = Math.min(1, m / 1.4);
  }
  return peaks;
}

