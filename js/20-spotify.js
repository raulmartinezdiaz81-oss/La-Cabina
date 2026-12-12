/* ================= Spotify (reproductor oficial incrustado) =================
   Solo se usa el reproductor oficial de Spotify (embed + su API de
   iframe): no se extrae ni se descarga audio de Spotify.
   Límites reales de ese reproductor, avisados en la interfaz:
   - Sin Premium solo suena un avance de unos 30 segundos por canción.
     (En la aplicación gratuita de Spotify suena entera con anuncios,
     pero eso no se puede traer a otra web.)
   - La API del reproductor incrustado permite reproducir/pausa y saber
     la posición, pero NO controlar el volumen: el volumen del canal,
     el fundido cruzado y el volumen general no le afectan.
   - Sin ecualizador, filtro, tempo, rayado, marcas, bucles, forma de
     onda real ni preescucha en cascos; tampoco entra en la grabación. */
const SP_TIPOS = { track: "canción", album: "álbum", playlist: "lista",
  artist: "artista", episode: "episodio", show: "programa" };
function parseSpotify(str) {
  if (!str) return null;
  str = String(str).trim();
  let m = str.match(/^spotify:(track|album|playlist|artist|episode|show):([A-Za-z0-9]{10,})$/i);
  if (m) return { type: m[1].toLowerCase(), id: m[2] };
  m = str.match(/open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{10,})/i);
  if (m) return { type: m[1].toLowerCase(), id: m[2] };
  return null;
}
const spUri = sp => "spotify:" + sp.type + ":" + sp.id;
const spEmbedUrl = sp => "https://open.spotify.com/embed/" + sp.type + "/" + sp.id + "?utm_source=generator";
const spUrl = sp => "https://open.spotify.com/" + sp.type + "/" + sp.id;
let spApiPromise = null;
function loadSpApi() {
  if (window.__spIframeApi) return Promise.resolve(window.__spIframeApi);
  if (spApiPromise) return spApiPromise;
  spApiPromise = new Promise((resolve, reject) => {
    const prev = window.onSpotifyIframeApiReady;
    window.onSpotifyIframeApiReady = api => {
      window.__spIframeApi = api;
      if (prev) prev(api);
      resolve(api);
    };
    const tag = document.createElement("script");
    tag.src = "https://open.spotify.com/embed/iframe-api/v1";
    tag.async = true;
    tag.onerror = () => { spApiPromise = null; reject(new Error("api")); };
    document.head.appendChild(tag);
    setTimeout(() => {
      if (!window.__spIframeApi) { spApiPromise = null; reject(new Error("timeout")); }
    }, 12000);
  });
  return spApiPromise;
}
function clearSpotify(d) {
  if (d.spCtrl) { try { d.spCtrl.destroy(); } catch (e) {} d.spCtrl = null; }
  d.sp = null; d.spPos = 0; d.spReady = false;
  if (d.els && d.els.spBox) { d.els.spBox.hidden = true; d.els.spPlayer.innerHTML = ""; }
}
let lastSpToast = 0;
function avisoSpotifyLimitado(d) {
  if (Date.now() - lastSpToast < 4000) return;
  lastSpToast = Date.now();
  toast("En Spotify solo va reproducir/pausa: sin buscar, marcas, bucles ni rayado. Con tu música descargada funciona todo.");
}
function spotifyPlay(d) {
  if (d.spCtrl && d.spReady) {
    try { d.spCtrl.play(); } catch (e) {}
    d.playing = true; refreshTransport(d);
  } else {
    toast("Pulsa ▶ dentro del reproductor de Spotify de la bandeja " + d.id.toUpperCase());
  }
}
function spotifyPause(d) {
  if (d.spCtrl && d.spReady) { try { d.spCtrl.pause(); } catch (e) {} }
  d.playing = false; refreshTransport(d);
}
function fetchSpTitle(sp, cb) {
  fetch("https://open.spotify.com/oembed?url=" + encodeURIComponent(spUrl(sp)))
    .then(r => r.ok ? r.json() : null)
    .then(j => { if (j && j.title) cb(j.title); })
    .catch(() => {});
}
function loadSpotify(d, input, titleOpt) {
  const sp = (input && typeof input === "object") ? input : parseSpotify(input);
  if (!sp) {
    toast("Ese enlace de Spotify no parece válido: pega uno de open.spotify.com (canción, álbum o lista)");
    return;
  }
  if (d.playing && !d.sp) pause(d, true);
  clearYt(d); clearSpotify(d); stopSource(d);
  d.sp = sp; d.demoId = ""; d.pcm = null; d.buffer = null;
  d.title = titleOpt || ("Spotify · " + (SP_TIPOS[sp.type] || sp.type));
  d.bpm = 0; d.dur = 30; d.pos = 0; d.spPos = 0; d.cuePoint = 0; d.playing = false;
  d.hotCues = new Array(8).fill(null);
  d.loop = { on: false, start: 0, end: 0, beats: 0, pendingIn: null };
  d.peaks = new Float32Array(560).fill(.07);
  d.els.spBox.hidden = false;
  d.els.spPlayer.innerHTML = "";
  refreshHead(d); renderPads(d); refreshLoopUI(d); refreshTransport(d);
  if (!titleOpt) fetchSpTitle(sp, t => {
    if (d.sp === sp) { d.title = t; refreshHead(d); }
  });
  toast("Cargando Spotify en bandeja " + d.id.toUpperCase() +
    "… Sin Premium solo sonará un avance de unos 30 segundos.");
  const hueco = document.createElement("div");
  d.els.spPlayer.appendChild(hueco);
  const respaldo = () => {
    if (d.sp !== sp) return;
    d.spCtrl = null; d.spReady = false;
    d.els.spPlayer.innerHTML =
      '<iframe title="Reproductor de Spotify" src="' + spEmbedUrl(sp) + '" ' +
      'width="100%" height="152" frameborder="0" loading="lazy" ' +
      'allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>';
    toast("Spotify listo en bandeja " + d.id.toUpperCase() +
      ": pulsa ▶ dentro del reproductor de Spotify");
  };
  loadSpApi().then(api => {
    if (d.sp !== sp) return;
    try {
      api.createController(hueco, { uri: spUri(sp), width: "100%", height: 152 }, ctrl => {
        if (d.sp !== sp) { try { ctrl.destroy(); } catch (e) {} return; }
        d.spCtrl = ctrl;
        ctrl.addListener("ready", () => {
          if (d.sp !== sp) return;
          d.spReady = true;
          toast("Spotify listo en bandeja " + d.id.toUpperCase() + ": pulsa ▶");
        });
        ctrl.addListener("playback_update", e => {
          if (d.sp !== sp || !e || !e.data) return;
          if (typeof e.data.position === "number") d.spPos = e.data.position / 1000;
          if (e.data.duration) {
            const dd = e.data.duration / 1000;
            if (Math.abs(dd - d.dur) > 1) { d.dur = dd; d.dirtyWave = true; }
          }
          const sonando = !e.data.isPaused;
          if (sonando !== d.playing) { d.playing = sonando; refreshTransport(d); }
        });
        ctrl.addListener("playback_started", () => {
          if (d.sp === sp) { d.playing = true; refreshTransport(d); }
        });
      });
    } catch (e) { respaldo(); }
  }).catch(respaldo);
}
