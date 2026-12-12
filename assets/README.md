# assets/

Iconos y manifiesto de la aplicación instalable (PWA) de La Cabina:

- `manifest.webmanifest` — copia por compatibilidad del manifiesto de la raíz (`../manifest.webmanifest`, el que enlaza `index.html`): nombre «La Cabina», modo independiente (`standalone`), fondo y tema negros, `start_url`/`scope`/`id` en la raíz del proyecto. La pantalla completa se pide con el botón «⛶ Pantalla completa» de la mesa, no en el manifiesto: con `fullscreen` el icono instalado no abría en el móvil.
- `icono.svg` — icono principal (propósito `any`).
- `icono-maskable.svg` — icono con zona segura para el recorte de Android (propósito `maskable`).

Son SVG de texto para poder subirlos al repositorio sin archivos binarios. El service worker (`sw.js`, en la raíz junto a `index.html`) los guarda en caché con el resto del app shell. La controladora en sí se sigue dibujando entera con CSS, sin imágenes.
