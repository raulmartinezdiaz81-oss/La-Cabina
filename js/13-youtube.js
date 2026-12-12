/* ================= YouTube (reproductor oficial) ================= */
function parseYtId(str) {
  if (!str) return null;
  str = String(str).trim();
  if (/^[\w-]{11}$/.test(str)) return str;
  const m = str.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}
let ytApiPromise = null;
function loadYtApi() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(); };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.onerror = () => { ytApiPromise = null; reject(new Error("api")); };
    document.head.appendChild(tag);
    setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytApiPromise = null; reject(new Error("timeout")); } }, 12000);
  });
  return ytApiPromise;
}
function clearYt(d) {
  if (d.ytPlayer) { try { d.ytPlayer.stopVideo(); } catch (e) {} }
  d.yt = null; d.ytId = null; d.ytPos = 0;
  if (d.els.ytBox) d.els.ytBox.hidden = true;
}
function fetchYtTitle(id, cb) {
  fetch("https://www.youtube.com/oembed?url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id) + "&format=json")
    .then(r => r.ok ? r.json() : null).then(j => { if (j && j.title) cb(j.title); }).catch(() => {});
}
function loadYouTube(d, input, titleOpt) {
  const id = parseYtId(input);
  if (!id) { toast("Ese enlace de YouTube no parece válido"); return; }
  if (d.playing && !d.yt) pause(d);
  clearSpotify(d);
  stopSource(d);
  d.ytId = id; d.demoId = ""; d.pcm = null; d.buffer = null;
  d.title = titleOpt || ("YouTube · " + id);
  d.bpm = 0; d.dur = 0; d.pos = 0; d.ytPos = 0; d.cuePoint = 0; d.playing = false;
  d.hotCues = new Array(8).fill(null);
  d.loop = { on: false, start: 0, end: 0, beats: 0, pendingIn: null };
  d.peaks = new Float32Array(560).fill(.07);
  d.els.ytBox.hidden = false;
  refreshHead(d); renderPads(d); refreshLoopUI(d); refreshTransport(d);
  if (!titleOpt) fetchYtTitle(id, t => { if (d.ytId === id) { d.title = t; refreshHead(d); } });
  toast("Cargando YouTube en bandeja " + d.id.toUpperCase() + "…");
  loadYtApi().then(() => {
    if (d.ytId !== id) return;
    if (d.ytPlayer && d.ytPlayerReady) {
      d.yt = d.ytPlayer; d.ytReady = true;
      try { d.yt.cueVideoById(id); } catch (e) {}
      updateYtVolume(d);
      toast("YouTube listo en bandeja " + d.id.toUpperCase() + ": pulsa ▶");
      return;
    }
    d.ytReady = false;
    d.ytPlayer = new YT.Player(d.els.ytPlayer, {
      videoId: id, playerVars: { playsinline: 1, rel: 0 },
      events: {
        onReady: e => {
          d.ytPlayerReady = true;
          if (d.ytId !== id) { try { e.target.stopVideo(); } catch (err) {} return; }
          d.yt = e.target; d.ytReady = true;
          try { d.dur = e.target.getDuration() || 0; } catch (err) {}
          updateYtVolume(d); d.dirtyWave = true;
          toast("YouTube listo en bandeja " + d.id.toUpperCase() + ": pulsa ▶");
        },
        onStateChange: e => {
          if (d.ytId !== id) return;
          if (e.data === 1) d.playing = true;
          else if (e.data === 2 || e.data === 0) d.playing = false;
          try {
            const dd = e.target.getDuration(); if (dd) d.dur = dd;
            const vd = e.target.getVideoData();
            if (vd && vd.title && d.title.indexOf("YouTube ·") === 0) { d.title = vd.title; refreshHead(d); }
          } catch (err) {}
          refreshTransport(d); d.dirtyWave = true;
        },
        onError: () => { if (d.ytId === id) toast("Ese vídeo no permite reproducirse incrustado; prueba otro enlace"); }
      }
    });
    d.yt = d.ytPlayer;
  }).catch(() => { if (d.ytId === id) toast("No se pudo conectar con YouTube (¿sin conexión?)"); });
}
