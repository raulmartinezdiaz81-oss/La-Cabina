/* La Cabina — service worker.
   Caché versionada del app shell para abrir la mesa sin conexión y
   actualizar limpio: al subir la versión se borran las cachés viejas.
   Funciona igual si este archivo vive en la raíz (sw.js, junto a
   index.html) o en assets/sw.js: la raíz de la app se deduce del ámbito.
   En el repositorio el app shell incluye también css/ y js/ (en la
   vista previa todo va dentro de index.html). */
"use strict";

const VERSION = "la-cabina-v10-2026-12-12-compartir";
const AMBITO = self.registration.scope;
const RAIZ = AMBITO.endsWith("/assets/")
  ? AMBITO.slice(0, -"assets/".length)
  : AMBITO;

const SHELL = [
  RAIZ,
  RAIZ + "index.html",
  RAIZ + "manifest.webmanifest",
  RAIZ + "assets/manifest.webmanifest",
  RAIZ + "assets/icono.svg",
  RAIZ + "assets/icono-maskable.svg",
  RAIZ + "css/styles.css",
  RAIZ + "js/01-utilidades.js",
  RAIZ + "js/02-temas-demo.js",
  RAIZ + "js/03-estado.js",
  RAIZ + "js/04-interfaz-dom.js",
  RAIZ + "js/05-controles.js",
  RAIZ + "js/06-audio-mezclador.js",
  RAIZ + "js/07-cascos-preescucha.js",
  RAIZ + "js/08-bandejas-transporte.js",
  RAIZ + "js/09-sampler.js",
  RAIZ + "js/10-interfaz-marcas.js",
  RAIZ + "js/11-forma-onda.js",
  RAIZ + "js/12-carga-temas.js",
  RAIZ + "js/13-youtube.js",
  RAIZ + "js/14-biblioteca.js",
  RAIZ + "js/15-cableado.js",
  RAIZ + "js/16-grabacion.js",
  RAIZ + "js/17-bucle-visual.js",
  RAIZ + "js/18-teclado-arranque.js",
  RAIZ + "js/20-spotify.js",
  RAIZ + "js/19-pantalla-instalacion.js"
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.all(
        /* Una a una: si falta un archivo, el resto se guarda igual. */
        SHELL.map((url) => cache.add(new Request(url, { cache: "reload" })).catch(() => null))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(
        nombres
          .filter((nombre) => nombre !== VERSION)
          .map((nombre) => caches.delete(nombre))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (evento) => {
  const peticion = evento.request;
  if (peticion.method !== "GET") return;

  const url = new URL(peticion.url);
  /* YouTube, Spotify, fuentes y demás servicios externos: red directa, sin caché. */
  if (url.origin !== self.location.origin) return;

  /* La página: primero red (así llega la versión nueva) y, si no hay
     conexión, la copia guardada. La respuesta de reserva está
     GARANTIZADA: nunca se devuelve undefined, que en la aplicación
     instalada dejaba el toque en el icono sin abrir nada. */
  if (peticion.mode === "navigate") {
    evento.respondWith(
      fetch(peticion)
        .then((respuesta) => {
          if (respuesta && respuesta.ok) {
            const copia = respuesta.clone();
            caches.open(VERSION)
              .then((cache) => cache.put(RAIZ + "index.html", copia))
              .catch(() => null);
          }
          return respuesta;
        })
        .catch(async () => {
          const guardada =
            (await caches.match(RAIZ + "index.html", { ignoreSearch: true })) ||
            (await caches.match(RAIZ, { ignoreSearch: true }));
          if (guardada) return guardada;
          return new Response(
            "<!doctype html><html lang=\"es\"><meta charset=\"utf-8\">" +
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
            "<title>La Cabina</title>" +
            "<body style=\"background:#000;color:#fff;font-family:sans-serif;" +
            "display:grid;place-items:center;min-height:100dvh;margin:0;text-align:center\">" +
            "<div><h1>La Cabina</h1><p>Sin conexión y sin copia guardada todavía.</p>" +
            "<p><a style=\"color:#ff8c1a\" href=\"" + RAIZ + "\">Volver a intentarlo</a></p></div>",
            { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        })
    );
    return;
  }

  /* Resto del app shell: caché primero y actualización en segundo plano.
     Si no hay copia ni red, respuesta 504 explícita, nunca undefined. */
  evento.respondWith(
    caches.match(peticion, { ignoreSearch: true }).then((guardada) => {
      const red = fetch(peticion)
        .then((respuesta) => {
          if (respuesta && respuesta.ok) {
            const copia = respuesta.clone();
            caches.open(VERSION)
              .then((cache) => cache.put(peticion, copia))
              .catch(() => null);
          }
          return respuesta;
        })
        .catch(() => guardada || new Response("", { status: 504, statusText: "Sin conexión" }));
      return guardada || red;
    })
  );
});
