# Poner en marcha el modo en línea

Para quien administra el servidor de SetPoint en Railway.

Dos personas pueden jugar un partido desde su casa, con la app de Android, la de iPhone o la página. Una crea una sala, manda el código de 4 letras y la otra lo escribe. El servidor solo pasa los mensajes entre los dos teléfonos.

**Aceptar el pull request no actualiza el servidor.** Hay que hacer los pasos 2 y 3 a mano.

## Pasos

1. **Acepta el pull request** del modo en línea. Ya incluye los anteriores (11, 12, 13 y 14), así que basta con ese.

2. **Cambia el código de la función en Railway.** Abre el servicio de SetPoint, reemplaza todo su código por el de [`funcion.ts`](funcion.ts) y publícalo. No toques las variables (`CLAVE_SUBIR`, `CLAVE_JUEGO`, `CARPETA`, `ABIERTO`) ni el volumen. Sin este paso el servidor rechaza a las apps, y también la subida del paso 3: el juego pesa más que lo que aceptaba la función anterior.

3. **Sube el juego nuevo** desde tu computador, con tu archivo `despliegue/claves.env` de siempre:

   ```bash
   git switch main && git pull && npm install && npm run build
   ```

   ```bash
   node despliegue/subir.mjs https://TU-DIRECCION
   ```

   Tiene que responder `200 Listo` y la cantidad de archivos.

4. **Manda la dirección del servidor** a quien arma las apps. Solo la dirección, que empieza con `https://`. Las claves no hacen falta: no las mandes ni las subas al repositorio.

## Armar las apps

La dirección queda guardada dentro de la app al armarla. Sin ella, el botón **En línea** no aparece.

```bash
VITE_SERVIDOR=https://TU-DIRECCION npm run android
```

Para iPhone es igual, con `npm run app`, y después se arma en Xcode.

## Revisar que funcione

1. `https://TU-DIRECCION/salud` responde `ok`.
2. En un teléfono: **En línea**, escribir el nombre, **Crear sala**. Aparecen 4 letras.
3. En el otro: **En línea**, escribir el nombre y las letras, **Entrar**. El partido parte solo.

| Qué dice | Qué pasa |
|---|---|
| No hay conexión | La dirección está mal, el servidor está apagado o falta el paso 2 |
| Uno de los dos tiene una versión vieja | Los dos juegos no salieron del mismo código. Hay que armar y subir de nuevo los dos |
| Esa sala ya no existe | El código está mal escrito, o pasaron 3 minutos sin nadie en la sala |

## Qué cambió en el servidor

- Acepta subidas de hasta 96 MB. Antes eran 24, y el juego empaquetado ya pesa cerca de 32.
- Acepta a las apps de Android y iPhone. No piden la clave del sitio, porque ya traen el juego adentro. La página la sigue pidiendo.
- Después de 20 códigos equivocados en un minuto, hace esperar a esa conexión.
- Quien abre una invitación en la página ya no pierde la sala al escribir la clave.

## Qué queda en cada teléfono

El nombre, el historial y el partido a medias se guardan en el teléfono de cada uno, no en el servidor. Si alguien borra la app, pierde su historial.

Un partido a medias se puede seguir durante 3 días. Pasados 3 minutos sin nadie, la sala se cierra, pero sirve crear otra: si los dos tienen el mismo partido pendiente, sigue donde quedó.

## Qué se probó y qué no

- Probado: partidos entre la app de Android simulada y un navegador, con retraso; salir de la app y volver; cerrarla a la mitad del partido y seguirlo; un final con revancha; y cortes de conexión justo al entrar.
- `funcion.ts` se probó imitando Bun en Node. Falta probarla en Railway.
- Falta jugar un partido completo entre dos teléfonos reales.

## Otra forma: un servidor de Node

`npm run build && npm start` levanta el juego y las salas juntos, sin Bun. No pide clave: cualquiera con la dirección puede abrir el juego. `npm run salas` prueba esas salas.
