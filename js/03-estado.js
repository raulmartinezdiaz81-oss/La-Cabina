/* ================= Estado ================= */
const PAD_COLORS = ["#ff8c1a", "#ffc21a", "#39d353", "#35b6ff", "#b26bff", "#ff4d8d", "#ff3b30", "#2ee6c8"];
const SAMPLE_NAMES = ["Bocina", "Sirena", "Subida", "Impacto", "Palmada", "Bombo", "Láser", "¡Vamos!"];
function newDeck(id, demoId) {
  const demo = DEMOS.find(d => d.id === demoId), pcm = getDemo(demoId);
  return {
    id, title: demo.title, bpm: demo.bpm, demoId, pcm, buffer: null,
    peaks: peaksOf(pcm.L, pcm.R, 560), dur: pcm.dur,
    playing: false, scrubbing: false, pos: 0, startAt: 0, startOffset: 0,
    tempoPct: 0, bend: 1, cuePoint: 0, hotCues: new Array(8).fill(null),
    padMode: "hot", loop: { on: false, start: 0, end: 0, beats: 0, pendingIn: null },
    sync: false, source: null, nodes: {}, els: {}, dirtyWave: true,
    yt: null, ytId: null, ytPos: 0, ytReady: false,
    sp: null, spCtrl: null, spPos: 0, spReady: false,
    trim: 0, eq: { hi: 0, mid: 0, low: 0 }, filter: 0, fader: .85, cueMon: false
  };
}
const decks = { a: newDeck("a", "house"), b: newDeck("b", "techno") };
const mixer = { xf: 0, master: .8, phones: .7, phonesMix: -1, cueMode: "normal",
  masterSink: "", cueSink: "", fxOn: false, fxType: "eco", fxDepth: .55, fxAssign: "ambos" };
const other = d => decks[d.id === "a" ? "b" : "a"];
const rateOf = d => (1 + d.tempoPct / 100) * d.bend;
const effBpm = d => d.bpm * (1 + d.tempoPct / 100);
