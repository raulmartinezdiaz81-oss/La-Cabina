/* ================= Controles: knobs y faders ================= */
function makeKnob(el, opts) {
  const ptr = $(".ptr", el);
  let enTope = false;
  const ctl = { value: opts.value,
    set(v, fire) {
      if (opts.detent != null && Math.abs(v - opts.detent) < (opts.max - opts.min) * .022) {
        v = opts.detent;
        if (!enTope && fire !== false && navigator.vibrate) navigator.vibrate(3);
        enTope = true;
      } else enTope = false;
      ctl.value = clamp(v, opts.min, opts.max);
      const frac = (ctl.value - opts.min) / (opts.max - opts.min);
      ptr.style.transform = `rotate(${-135 + frac * 270}deg)`;
      el.setAttribute("aria-valuenow", ctl.value.toFixed(2));
      if (fire !== false && opts.onChange) opts.onChange(ctl.value);
    } };
  let startY = 0, startV = 0, pid = null;
  el.addEventListener("pointerdown", e => { pid = e.pointerId; startY = e.clientY; startV = ctl.value;
    el.setPointerCapture(pid); ensureAudio(); e.preventDefault(); });
  el.addEventListener("pointermove", e => { if (e.pointerId !== pid) return;
    const range = opts.max - opts.min;
    ctl.set(startV + (startY - e.clientY) / (e.shiftKey ? 640 : 160) * range); });
  const end = e => { if (e.pointerId === pid) pid = null; };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  el.addEventListener("dblclick", () => ctl.set(opts.reset != null ? opts.reset : opts.value));
  el.addEventListener("wheel", e => { e.preventDefault(); ensureAudio();
    ctl.set(ctl.value - Math.sign(e.deltaY) * (opts.max - opts.min) / (e.shiftKey ? 200 : 40)); }, { passive: false });
  el.addEventListener("keydown", e => { const st = (opts.max - opts.min) / 40;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") { ctl.set(ctl.value + st); e.preventDefault(); }
    if (e.key === "ArrowDown" || e.key === "ArrowLeft") { ctl.set(ctl.value - st); e.preventDefault(); } });
  ctl.set(opts.value, false);
  return ctl;
}
function makeFader(el, opts) {
  const handle = $(".handle", el), vertical = el.classList.contains("v");
  let enTopeF = false;
  const ctl = { value: opts.value,
    set(v, fire) {
      if (opts.detent != null && Math.abs(v - opts.detent) < (opts.max - opts.min) * .016) {
        v = opts.detent;
        if (!enTopeF && fire !== false && navigator.vibrate) navigator.vibrate(3);
        enTopeF = true;
      } else enTopeF = false;
      ctl.value = clamp(v, opts.min, opts.max);
      let frac = (ctl.value - opts.min) / (opts.max - opts.min); /* 0=min 1=max */
      if (vertical) { const topFrac = opts.invert ? frac : 1 - frac;
        handle.style.top = `calc(${topFrac * 100}% + ${(0.5 - topFrac) * 20}px - 10px)`; }
      else handle.style.left = `calc(${frac * 100}% + ${(0.5 - frac) * 22}px - 11px)`;
      el.setAttribute("aria-valuenow", ctl.value.toFixed(2));
      if (fire !== false && opts.onChange) opts.onChange(ctl.value);
    } };
  let pid = null;
  const fromEvent = e => { const r = el.getBoundingClientRect(); let frac;
    if (vertical) { frac = clamp((e.clientY - r.top) / r.height, 0, 1); frac = opts.invert ? frac : 1 - frac; }
    else frac = clamp((e.clientX - r.left) / r.width, 0, 1);
    ctl.set(opts.min + frac * (opts.max - opts.min)); };
  el.addEventListener("pointerdown", e => { pid = e.pointerId; el.setPointerCapture(pid); ensureAudio(); fromEvent(e); e.preventDefault(); });
  el.addEventListener("pointermove", e => { if (e.pointerId === pid) fromEvent(e); });
  const end = e => { if (e.pointerId === pid) pid = null; };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  el.addEventListener("dblclick", () => { if (opts.reset != null) ctl.set(opts.reset); });
  el.addEventListener("wheel", e => { e.preventDefault(); ensureAudio();
    ctl.set(ctl.value - Math.sign(e.deltaY) * (opts.max - opts.min) / 40); }, { passive: false });
  el.addEventListener("keydown", e => { const st = (opts.max - opts.min) / 40;
    if (["ArrowUp", "ArrowRight"].includes(e.key)) { ctl.set(ctl.value + st); e.preventDefault(); }
    if (["ArrowDown", "ArrowLeft"].includes(e.key)) { ctl.set(ctl.value - st); e.preventDefault(); } });
  ctl.set(opts.value, false);
  return ctl;
}

