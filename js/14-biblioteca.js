/* ================= Biblioteca «Tu música» ================= */
const library = [];
function fmtSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.round(n / 1024) + " KB"; }
function renderLibrary() {
  const box = $("#libList");
  if (!library.length) {
    box.innerHTML = `<div class="lib-empty">Todavía no hay temas. Añade tu música descargada (puedes seleccionar varios archivos o arrastrarlos aquí) o pega enlaces de YouTube o de Spotify, y mándalos a la bandeja A o B.</div>`;
    return;
  }
  box.innerHTML = library.map((it, i) => `
    <div class="lib-item">
      <div class="ico ${it.type === "yt" ? "yt" : it.type === "sp" ? "sp" : ""}">${it.type === "yt" ? "▶" : it.type === "sp" ? "S" : "♪"}</div>
      <div class="t">${it.title.replace(/</g, "&lt;")}<small>${it.type === "yt" ? "YouTube" : it.type === "sp" ? "Spotify · " + (SP_TIPOS[it.spType] || it.spType) + " · sin Premium, avance de unos 30 s" : "Archivo descargado · " + fmtSize(it.file.size)}</small></div>
      <button type="button" class="toA" data-lib="${i}" data-to="a">→ A</button>
      <button type="button" class="toB" data-lib="${i}" data-to="b">→ B</button>
      <button type="button" data-lib="${i}" data-to="del" aria-label="Quitar de la lista">✕</button>
    </div>`).join("");
}
function wireLibrary() {
  const panel = $("#library"), input = $("#libFiles");
  $("#libAddFiles").addEventListener("click", () => input.click());
  const addFiles = files => {
    let n = 0;
    Array.from(files || []).forEach(f => {
      if (f.type.startsWith("audio") || /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(f.name)) {
        library.push({ type: "file", file: f, title: f.name.replace(/\.[^.]+$/, "") }); n++;
      }
    });
    renderLibrary();
    if (n) toast(n + (n === 1 ? " tema añadido" : " temas añadidos") + " a tu música");
    else toast("No se encontró audio en esos archivos");
  };
  input.addEventListener("change", () => { addFiles(input.files); input.value = ""; });
  ["dragenter", "dragover"].forEach(ev => panel.addEventListener(ev, e => { e.preventDefault(); panel.classList.add("drop"); }));
  ["dragleave", "drop"].forEach(ev => panel.addEventListener(ev, e => { e.preventDefault(); panel.classList.remove("drop"); }));
  panel.addEventListener("drop", e => addFiles(e.dataTransfer.files));
  const addYt = () => {
    const field = $("#libYtUrl"), id = parseYtId(field.value);
    if (!id) { toast("Ese enlace de YouTube no parece válido"); return; }
    const item = { type: "yt", id, title: "YouTube · " + id };
    library.push(item); field.value = ""; renderLibrary();
    fetchYtTitle(id, t => { item.title = t; renderLibrary(); });
    toast("Enlace de YouTube añadido a tu música");
  };
  $("#libAddYt").addEventListener("click", addYt);
  $("#libYtUrl").addEventListener("keydown", e => { if (e.key === "Enter") addYt(); });
  const addSp = () => {
    const field = $("#libSpUrl"), sp = parseSpotify(field.value);
    if (!sp) { toast("Ese enlace de Spotify no parece válido: pega uno de open.spotify.com (canción, álbum o lista)"); return; }
    const item = { type: "sp", spType: sp.type, id: sp.id,
      title: "Spotify · " + (SP_TIPOS[sp.type] || sp.type) };
    library.push(item); field.value = ""; renderLibrary();
    fetchSpTitle(sp, t => { item.title = t; renderLibrary(); });
    toast("Enlace de Spotify añadido a tu música. Sin Premium solo sonará un avance de unos 30 segundos.");
  };
  $("#libAddSp").addEventListener("click", addSp);
  $("#libSpUrl").addEventListener("keydown", e => { if (e.key === "Enter") addSp(); });
  $("#libList").addEventListener("click", e => {
    const btn = e.target.closest("button[data-lib]"); if (!btn) return;
    const it = library[parseInt(btn.dataset.lib, 10)]; if (!it) return;
    if (btn.dataset.to === "del") { library.splice(parseInt(btn.dataset.lib, 10), 1); renderLibrary(); return; }
    const d = decks[btn.dataset.to];
    if (it.type === "file") loadFile(d, it.file);
    else if (it.type === "sp") loadSpotify(d, { type: it.spType, id: it.id },
      it.title.indexOf("Spotify ·") === 0 ? null : it.title);
    else loadYouTube(d, it.id, it.title.indexOf("YouTube ·") === 0 ? null : it.title);
    if (document.body.classList.contains("mostrar-musica")) cerrarMusica();
    else window.scrollTo({ top: 0, behavior: "smooth" });
  });
  renderLibrary();
}
