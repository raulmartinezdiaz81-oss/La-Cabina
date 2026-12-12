# La Cabina

Controladora DJ web de dos bandejas, estilo DDJ-400, totalmente en castellano y pensada para que parezca y se comporte como hardware real. Funciona en el navegador, en móvil y en ordenador, sin instalar nada.

**Web en vivo:** https://raulmartinezdiaz81-oss.github.io/La-Cabina/ *(cuando GitHub Pages esté activado: Settings → Pages → Deploy from a branch → `main` / raíz)*

## Qué hace

- **Dos bandejas** con platos que giran, tienen inercia al soltarlos y se arrastran para hacer scratch o buscar. Reproducir arranca como un vinilo y pausar frena; la marca corta al instante.
- **Mezclador central**: ganancia, agudos, medios, graves, filtro, fundido cruzado, volumen principal, medidores de nivel y efectos al ritmo (eco y reverberación).
- **Marcas rápidas**: con la música sonando, toca una almohadilla vacía para guardar ese punto, tócala otra vez para saltar ahí sonando y mantenla pulsada para borrarla. Se ven numeradas en la forma de onda. También hay modos de sonidos (sampler) y bucle.
- **Cascos · Preescucha**: escucha en privado la bandeja que vas a meter mientras fuera suena la otra.
  - En el móvil (una sola salida): modo **dividida**, oído izquierdo la preescucha y derecho la mezcla.
  - En un ordenador con dos salidas de audio (tarjeta externa o controladora real): salida de altavoces y de cascos por separado.
- **Tu música**: carga tus archivos descargados en la biblioteca y asígnalos a la bandeja A o B, con forma de onda y pulsos por minuto estimados. Con archivos propios funciona todo: ecualizador, scratch, tempo, sincronizar y efectos.
- **Enlaces de YouTube**: pega un enlace y se reproduce con el reproductor oficial de YouTube. Por cómo funciona ese reproductor, ahí solo van reproducir/pausa, buscar, marcas y volumen en la mezcla; no ecualizador, scratch ni tempo, y no se puede mandar a los cascos.
- **Temas de ejemplo** generados en el propio navegador para probar al instante sin cargar nada.
- **Grabación de la mezcla** descargable (`mezcla-la-cabina.webm`).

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
  18-teclado-arranque.js    Atajos de teclado y arranque
assets/                     Imágenes e iconos futuros (ver su README)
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
- YouTube se reproduce solo con su reproductor oficial; no se extrae ni se descarga su audio.
