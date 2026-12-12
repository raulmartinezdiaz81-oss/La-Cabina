# assets/

Iconos y manifiesto de la aplicación instalable (PWA) de La Cabina:

- `manifest.webmanifest` — nombre «La Cabina», pantalla completa, horizontal, fondo y tema negros. Su `start_url` y `scope` apuntan a `../` (la raíz del proyecto), porque el manifiesto vive en esta carpeta.
- `icono.svg` — icono principal (propósito `any`).
- `icono-maskable.svg` — icono con zona segura para el recorte de Android (propósito `maskable`).

Son SVG de texto para poder subirlos al repositorio sin archivos binarios. El service worker (`sw.js`, en la raíz junto a `index.html`) los guarda en caché con el resto del app shell. La controladora en sí se sigue dibujando entera con CSS, sin imágenes.
