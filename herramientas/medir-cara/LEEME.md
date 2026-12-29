# Medir caras desde las láminas

1. Copiar esta carpeta a una temporal, con `laminas/` (`jugador-<id>.png`) y `salida/` (dentro, `base.json`).
2. Ahí: `npm i @mediapipe/tasks-vision` y bajar `face_landmarker.task` de la página de MediaPipe.
3. `cajas.json` dice, por lámina, de qué columna a qué columna está cada cara: `frente`, `perfil`, `tres` y, si la hay, `pelo` (sin gorro ni vincha).
4. `node sirve.mjs` y abrir `http://127.0.0.1:9445/pagina.html?f=jugador-&s=laminas`. Al terminar, el título dice "listo".
5. Desde el proyecto: `node herramientas/cara.mjs CARPETA`. Escribe `puntos`, `volumen`, `piel` y `labio` en cada `caras/<id>.json`; lo demás no lo toca.
6. Afinar mirando el resultado: sacar una foto de las caras 3D con `ver.html?cabeza=<ids en el orden de cajas.json>&v=0&col=5&sin&an=2560&al=2048&pers=1.7&fondo=ffffff`, cortarla con `node herramientas/medir-cara/comparar.mjs CARPETA cortar foto.png`, abrir `pagina.html?f=modelo-&s=modelos` y correr `node herramientas/cara.mjs CARPETA ajustar`. Una vez basta: repetirlo marca arrugas que no existen.
7. `node herramientas/medir-cara/comparar.mjs CARPETA medir` dice cuánto se pasa cada cara de su lámina (ancho, alto, nariz, boca). Mandíbula y pómulos tienen que quedar cerca de 0 %. Y siempre mirar la lámina y el modelo lado a lado.
