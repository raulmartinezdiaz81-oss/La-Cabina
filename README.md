# La Cabina

Controladora DJ web de dos bandejas, estilo DDJ-400, totalmente en castellano y pensada para que parezca y se comporte como hardware real. Funciona en el navegador, en móvil y en ordenador, y se puede **instalar como aplicación** (PWA) en el móvil: queda con su icono, se abre como una aplicación (modo independiente; la pantalla completa se pide con su botón) y al girar a horizontal la mesa se ajusta exacta a la pantalla. Abre sin conexión.

**Web en vivo:** https://raulmartinezdiaz81-oss.github.io/La-Cabina/

## Qué hace

- **Dos bandejas** con platos que giran, tienen inercia al soltarlos y se arrastran para hacer scratch o buscar. Reproducir arranca como un vinilo y pausar frena; la marca corta al instante.
- **Mezclador central**: ganancia, agudos, medios, graves, filtro, fundido cruzado, volumen principal, medidores de nivel y efectos al ritmo (eco y reverberación).
- **Marcas rápidas**: con la música sonando, toca una almohadilla vacía para guardar ese punto, tócala otra vez para saltar ahí sonando y mantenla pulsada para borrarla. Se ven numeradas en la forma de onda. También hay modos de sonidos (sampler) y bucle.
- **Cascos · Preescucha**: escucha en privado la bandeja que vas a meter mientras fuera suena la otra.
  - En el móvil (una sola salida): modo **dividida**, oído izquierdo la preescucha y derecho la mezcla.
  - En un ordenador con dos salidas de audio (tarjeta externa o controladora real): salida de altavoces y de cascos por separado.
- **Tu música**: carga tus archivos descargados en la biblioteca y asígnalos a la bandeja A o B, con forma de onda y pulsos por minuto estimados. Con archivos propios funciona todo: ecualizador, scratch, tempo, sincronizar y efectos.
- **Enlaces de YouTube**: pega un enlace y se reproduce con el reproductor oficial de YouTube. Por cómo funciona ese reproductor, ahí solo van reproducir/pausa, buscar, marcas y volumen en la mezcla; no ecualizador, scratch ni tempo, y no se puede mandar a los cascos.
- **Enlaces de Spotify**: pega un enlace de canción, álbum o lista (`open.spotify.com/…` o `spotify:track:…`) en una bandeja o en «Tu música» y mándalo a la bandeja A o B; suena con el reproductor oficial incrustado de Spotify. **Sin Premium solo suena un avance de unos 30 segundos por canción**, porque así lo limita Spotify en reproductores incrustados (en su aplicación gratuita suena entera con anuncios, pero eso no se puede traer a otra web); con Premium y la sesión iniciada en ese navegador puede sonar entera. Solo va reproducir/pausa: Spotify no deja controlar su volumen desde la mesa (volumen del canal, fundido cruzado y volumen general no le afectan) y no hay ecualizador, tempo, scratch, marcas, bucles ni preescucha en cascos; tampoco entra en la grabación.
- **Temas de ejemplo** generados en el propio navegador para probar al instante sin cargar nada.
- **Grabación de la mezcla** descargable (`mezcla-la-cabina.webm`).
- **Instalable (PWA)**: botón «⬇ Instalar La Cabina» (si el navegador no ofrece la instalación, la propia página explica cómo hacerlo a mano en Android/Chrome), botón «⛶ Pantalla completa» con bloqueo en horizontal y ajuste exacto de la mesa a la pantalla — plato A a la izquierda, mezclador en el centro y plato B a la derecha, sin deslizar ni controles cortados. Instalada abre sin conexión (tu música descargada y los temas de ejemplo funcionan; YouTube y Spotify necesitan internet).

## Instalar en el móvil (Android, Chrome)

1. Abre https://raulmartinezdiaz81-oss.github.io/La-Cabina/ en **Chrome**.
2. Pulsa **«⬇ Instalar La Cabina»** arriba y confirma con **«Instalar»**.
3. Si no aparece la instalación automática: menú **⋮** de Chrome → **«Instalar aplicación»** (o «Añadir a pantalla de inicio») → **«Instalar»**.
4. Ábrela desde su icono, gira el móvil a horizontal y, si quieres quitar las barras, pulsa «⛶ Pantalla completa».
5. Si tenías instalada una versión anterior que no abría al tocar el icono, desinstálala primero (mantén pulsado el icono → Desinstalar) y vuelve a instalarla desde la web: el paquete instalado guarda el modo de apertura antiguo y no se actualiza solo.

## Estructura del proyecto

Pensada para ir mejorándola por partes. Los archivos de `js/` se cargan en orden numérico desde `index.html`; entre todos forman el mismo programa que la vista previa original, partido por áreas:

```
index.html                  Página principal: carga css/ y js/ en orden
css/
  styles.css                Aspecto de la controladora (metal, platos, mandos…)
js/
  01-utilidades.js          Ayudantes generales
  02-temas-demo.js          Temas de ejemplo generados con Web Audio
  03-estado.js              Estado de bandejas, mezclador y biblioteca
  04-interfaz-dom.js        Construcción de la controladora en la página
  05-controles.js           Mandos giratorios y deslizadores (tacto real)
  06-audio-mezclador.js     Motor de audio, ecualizador, filtro, efectos
  07-cascos-preescucha.js   Preescucha: modo dividida y dos salidas
  08-bandejas-transporte.js Reproducir, pausa, marca, tempo, bucles
  09-sampler.js             Sonidos de las almohadillas
  10-interfaz-marcas.js     Refresco de la interfaz y marcas rápidas
  11-forma-onda.js          Dibujo de la forma de onda y rejilla de tiempos
  12-carga-temas.js         Carga de archivos y temas de ejemplo
  13-youtube.js             Reproductor oficial de YouTube
  14-biblioteca.js          Biblioteca «Tu música»
  15-cableado.js            Conexión de botones y controles
  16-grabacion.js           Grabación de la mezcla
  17-bucle-visual.js        Animación de platos y medidores
  18-teclado-arranque.js    Atajos de teclado
  20-spotify.js             Reproductor oficial incrustado de Spotify (se carga antes del 19)
  19-pantalla-instalacion.js Ajuste exacto a la pantalla, pantalla completa, instalación (PWA) y arranque
sw.js                       Service worker: app shell en caché para abrir sin conexión
assets/
manifest.webmanifest        Manifiesto de la aplicación instalable (La Cabina, modo independiente, en la raíz)
  manifest.webmanifest      Copia del manifiesto en assets/ por compatibilidad
  icono.svg                 Icono de la aplicación (SVG)
  icono-maskable.svg        Icono recortable (maskable) para Android
docs/
  mejoras.md                Ideas de mejora para llevarla a otro nivel
```

## Probar en local

Abre `index.html` en el navegador, o sirve la carpeta con cualquier servidor estático, por ejemplo:

```bash
python3 -m http.server 8000
```

y entra en `http://localhost:8000`.

## Notas

- Todo el audio propio se procesa con Web Audio en el navegador; ningún archivo se sube a ningún servidor.
- YouTube y Spotify se reproducen solo con sus reproductores oficiales incrustados; no se extrae ni se descarga su audio. La única descarga es la grabación de tu propia mezcla.
