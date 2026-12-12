/* ================= Teclado y arranque ================= */
document.addEventListener("keydown", e => {
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === "1") { ensureAudio(); decks.a.playing ? pause(decks.a) : play(decks.a); }
  else if (k === "2") { ensureAudio(); decks.b.playing ? pause(decks.b) : play(decks.b); }
  else if (k === "q") { ensureAudio(); const d = decks.a; if (d.playing) { pause(d, true); seek(d, d.cuePoint); } else play(d); }
  else if (k === "w") { ensureAudio(); const d = decks.b; if (d.playing) { pause(d, true); seek(d, d.cuePoint); } else play(d); }
  else if (e.key === "ArrowLeft" && xfCtlHolder.ctl) xfCtlHolder.ctl.set(clamp(mixer.xf - .12, -1, 1));
  else if (e.key === "ArrowRight" && xfCtlHolder.ctl) xfCtlHolder.ctl.set(clamp(mixer.xf + .12, -1, 1));
});
window.addEventListener("resize", () => Object.values(decks).forEach(d => d.dirtyWave = true));
document.addEventListener("pointerdown", e => {
  if (AC && AC.state === "suspended") AC.resume();
  if (navigator.vibrate && e.target.closest && e.target.closest("button")) navigator.vibrate(4);
}, true);

buildDOM();
wireDeck(decks.a);
wireDeck(decks.b);
wireMixer();
wireRecorder();
wireLibrary();
requestAnimationFrame(frame);
