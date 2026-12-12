/* ================= Construcción del DOM ================= */
function knobHTML(name, label, cls) {
  return `<div class="knob-wrap"><div class="knob ${cls || ""}" data-knob="${name}" role="slider" tabindex="0" aria-label="${label}"><div class="cap"></div><div class="ptr"></div></div><div class="lbl">${label}</div></div>`;
}
function deckHTML(id) {
  const opts = `<option value="">— Tu tema / YouTube / Spotify —</option>` +
    DEMOS.map(d => `<option value="${d.id}">${d.title} · ${d.bpm} PPM</option>`).join("");
  return `
  <span class="screw" style="top:8px;left:8px"></span><span class="screw" style="top:8px;right:8px"></span>
  <div class="deck-head">
    <select data-el="demo" aria-label="Tema de ejemplo bandeja ${id.toUpperCase()}">${opts}</select>
    <button class="load-btn" data-el="load" type="button">Cargar tema</button>
    <input type="file" data-el="file" accept="audio/*" hidden>
  </div>
  <div class="link-rows">
  <div class="yt-row">
    <input type="text" data-el="ytUrl" placeholder="Pega enlace de YouTube…" aria-label="Enlace de YouTube bandeja ${id.toUpperCase()}">
    <button class="load-btn" data-el="ytLoad" type="button">▶ YouTube</button>
  </div>
  <div class="yt-row sp-row">
    <input type="text" data-el="spUrl" placeholder="Pega enlace de Spotify…" aria-label="Enlace de Spotify bandeja ${id.toUpperCase()}">
    <button class="load-btn sp-btn" data-el="spLoad" type="button">▶ Spotify</button>
  </div>
  </div>
  <div class="embed-boxes">
  <div class="yt-box" data-el="ytBox" hidden>
    <div data-el="ytPlayer"></div>
    <div class="yt-note"><b>YouTube en esta bandeja:</b> reproducir/pausa, buscar en la onda, marcas rápidas, bucle y volumen/fundido cruzado. Ecualizador, filtro, tempo, sincronización y rayado solo funcionan con tu música descargada.</div>
  </div>
  <div class="yt-box sp-box" data-el="spBox" hidden>
    <div data-el="spPlayer"></div>
    <div class="yt-note sp-note"><b>Spotify en esta bandeja:</b> sin Premium, Spotify solo deja escuchar un avance de unos 30 segundos en reproductores incrustados como este (en su aplicación gratuita suena entera con anuncios, pero eso no se puede traer a otra web). Solo va reproducir/pausa con el botón ▶ de la bandeja o dentro del reproductor de Spotify. Spotify no deja controlar su volumen desde la mesa: el volumen del canal, el fundido cruzado, el ecualizador, el tempo, el rayado, las marcas y la preescucha en cascos no le afectan, y no entra en la grabación. Con Premium y la sesión iniciada en este navegador puede sonar entera.</div>
  </div>
  </div>
  <div class="silk-row"><span>Bandeja ${id.toUpperCase()}</span><span>Plato · Vinilo</span></div>
  <div class="jog-row">
    <div class="jog-wrap">
      <div class="jog" data-el="jog" role="slider" tabindex="0" aria-label="Plato giratorio bandeja ${id.toUpperCase()}, arrastra para rayar el disco">
        <div class="platter" data-el="platter"><div class="marker"></div></div>
        <div class="jog-center"><div><div class="big" data-el="jogBpm">124</div><div class="small">PPM · BANDEJA ${id.toUpperCase()}</div></div></div>
      </div>
    </div>
    <div class="tempo-col">
      <div class="lbl">Tempo</div>
      <div class="tempo-val" data-el="tempoVal">+0.0%</div>
      <div class="fader v" data-fader="tempo" role="slider" tabindex="0" aria-label="Tempo bandeja ${id.toUpperCase()}"><div class="ticks"></div><div class="track"></div><div class="handle"></div></div>
      <div class="lbl">Ajuste</div>
      <div class="bend-row">
        <button class="hbtn" data-el="bendDown" type="button" aria-label="Frenar">−</button>
        <button class="hbtn" data-el="bendUp" type="button" aria-label="Acelerar">+</button>
      </div>
    </div>
  </div>
  <div class="loop-row">
    <span class="lbl">Bucle</span>
    <button class="hbtn" data-loop="in" type="button">Inicio</button>
    <button class="hbtn" data-loop="out" type="button">Fin</button>
    <button class="hbtn" data-loop="1" type="button">1</button>
    <button class="hbtn" data-loop="2" type="button">2</button>
    <button class="hbtn" data-loop="4" type="button">4</button>
    <button class="hbtn" data-loop="8" type="button">8</button>
    <button class="hbtn" data-loop="exit" type="button">Salir</button>
  </div>
  <div class="jump-row">
    <button class="hbtn" data-jump="-4" type="button">« 4 tiempos</button>
    <button class="hbtn" data-jump="-1" type="button">« 1</button>
    <button class="hbtn" data-jump="1" type="button">1 »</button>
    <button class="hbtn" data-jump="4" type="button">4 tiempos »</button>
  </div>
  <div class="transport">
    <div class="tcol"><button class="round-btn cue-btn" data-el="cue" type="button" aria-label="Marca principal: mantén pulsado para escuchar desde la marca">MARCA</button><div class="cap" data-el="cueCap">Marca 0:00</div></div>
    <div class="tcol"><button class="round-btn play-btn" data-el="play" type="button" aria-label="Reproducir / pausa">▶</button><div class="cap">Reproducir</div></div>
    <button class="hbtn sync blue" data-el="sync" type="button">Sincronizar</button>
  </div>
  <div class="pad-modes">
    <button class="hbtn" data-padmode="hot" type="button">Marcas rápidas</button>
    <button class="hbtn" data-padmode="sampler" type="button">Sonidos</button>
    <button class="hbtn" data-padmode="loop" type="button">Bucle</button>
  </div>
  <div class="pads" data-el="pads"></div>
  <div class="pad-hint" data-el="padHint"></div>`;
}
function chanHTML(id) {
  return `<div class="chan ${id}" data-chan="${id}">
    <div class="ch-title">CANAL ${id === "a" ? "1" : "2"}</div>
    ${knobHTML("trim", "Ganancia", "small")}
    ${knobHTML("hi", "Agudos")}
    ${knobHTML("mid", "Medios")}
    ${knobHTML("low", "Graves")}
    ${knobHTML("filter", "Filtro", id === "a" ? "orange" : "blue")}
    <button class="hbtn cue-mon" data-el="cueMon" type="button" aria-pressed="false" aria-label="Preescucha bandeja ${id.toUpperCase()} en cascos">Preescucha ${id.toUpperCase()} 🎧</button>
    <div class="chan-fader"><div class="fader v" data-fader="chan" role="slider" tabindex="0" aria-label="Volumen del canal ${id === "a" ? "1" : "2"}"><div class="ticks"></div><div class="track"></div><div class="handle"></div></div></div>
  </div>`;
}
function buildDOM() {
  $("#screen").innerHTML = ["a", "b"].map(id => `
    <div class="lane ${id}" data-lane="${id}">
      <div class="tag">${id.toUpperCase()}</div>
      <canvas data-el="wave" aria-label="Forma de onda bandeja ${id.toUpperCase()}"></canvas>
      <div class="info"><div class="title" data-el="title"></div>
      <div class="meta"><b data-el="bpm">–</b> PPM · <span data-el="time">0:00 / 0:00</span></div></div>
    </div>`).join("");
  const meter = id => `<div class="meter" data-meter="${id}">${Array.from({ length: 14 }, (_, i) =>
    `<i class="${i > 11 ? "r" : i > 9 ? "y" : "g"}"></i>`).join("")}</div>`;
  $("#controller").innerHTML = `
    <section class="deck a" id="deck-a">${deckHTML("a")}</section>
    <section class="mixer" id="mixer">
      <span class="screw" style="top:8px;left:8px"></span><span class="screw" style="top:8px;right:8px"></span>
      <div class="master-row">
        ${knobHTML("phones", "Auriculares", "small")}
        <div style="text-align:center;padding-top:8px">
          <div style="font-family:'Barlow Condensed',sans-serif;font-weight:700;letter-spacing:.24em;font-size:16px">MEZCLADOR</div>
          <div class="lbl" style="margin-top:3px">2 canales · Ecualizador · Filtro</div>
        </div>
        ${knobHTML("master", "General", "small")}
      </div>
      <div class="mix-grid">
        ${chanHTML("a")}
        <div class="meters">${meter("a")}${meter("b")}</div>
        ${chanHTML("b")}
      </div>
      <div class="fx-box">
        <div class="lbl" style="margin-bottom:8px">Efectos al ritmo</div>
        <div class="fx-row">
          <button class="hbtn blue" data-fx="eco" type="button">Eco</button>
          <button class="hbtn blue" data-fx="reverb" type="button">Reverberación</button>
          ${knobHTML("fxdepth", "Nivel", "small")}
          <button class="hbtn" data-el="fxAssign" type="button">Efecto: Ambos</button>
          <button class="fx-on" data-el="fxOn" type="button" aria-label="Activar o apagar el efecto">Activar</button>
        </div>
      </div>
      <div class="phones-box">
        <div class="lbl" style="margin-bottom:2px">Cascos · Preescucha</div>
        <p class="phones-help">Así trabaja un DJ: el público oye la mezcla por los <b>altavoces</b> y él escucha en los <b>cascos</b> la bandeja que está preparando, aunque su volumen esté bajado o el fundido cruzado esté al otro lado. Marca <b>Preescucha A</b> o <b>B</b> en su canal y elige cómo sale:</p>
        <div class="cue-modes" role="group" aria-label="Modo de salida de cascos">
          <button class="hbtn" data-cuemode="normal" type="button">Solo altavoces</button>
          <button class="hbtn" data-cuemode="split" type="button">Dividida en cascos</button>
          <button class="hbtn" data-cuemode="dual" type="button">Dos salidas</button>
        </div>
        <div class="split-legend"><span class="l">◀ oído izquierdo: preescucha</span><span class="r">oído derecho: mezcla ▶</span></div>
        <div class="phones-row">
          <div>${knobHTML("phonesmix", "Mezcla cascos", "small")}
            <div class="mix-lbls"><span>Preesc.</span><span>Mezcla</span></div></div>
          <div class="phones-note">Volumen de cascos: mando <b>Auriculares</b> de arriba. <b>Mezcla cascos</b> decide cuánto de la mezcla general entra también en los cascos, como en la mesa real.</div>
        </div>
        <div class="sink-row"><label for="sinkMaster">Salida mezcla</label>
          <select id="sinkMaster" data-el="sinkMaster" aria-label="Dispositivo de salida de la mezcla general"><option value="">Predeterminada del sistema</option></select></div>
        <div class="sink-row"><label for="sinkCue">Salida cascos</label>
          <select id="sinkCue" data-el="sinkCue" aria-label="Dispositivo de salida de cascos para la preescucha"><option value="">Predeterminada del sistema</option></select></div>
        <div class="phones-row">
          <button class="hbtn" data-el="findOutputs" type="button" style="flex:1">Buscar salidas de audio</button>
        </div>
        <div class="phones-status" data-el="phonesStatus" role="status"></div>
        <audio data-el="masterOut" hidden></audio>
        <audio data-el="cueOut" hidden></audio>
      </div>
      <div class="xfader-wrap">
        <div class="xfader-labels"><span>◀ Bandeja A</span><span>Fundido cruzado</span><span>Bandeja B ▶</span></div>
        <div class="fader h" data-fader="xf" role="slider" tabindex="0" aria-label="Fundido cruzado entre bandejas"><div class="ticks"></div><div class="track"></div><div class="handle"></div></div>
      </div>
    </section>
    <section class="deck b" id="deck-b">${deckHTML("b")}</section>`;
}
