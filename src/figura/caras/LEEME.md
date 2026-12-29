# Cómo cambiar la cara de un jugador

Cada jugador tiene su archivo en esta carpeta: `<id>.json` (por ejemplo `alcaraz.json`). El `id` es el primer texto de su línea en `src/juego/jugadores.ts`. Para cambiar una cara **basta tocar ese archivo**; el resto del juego no se toca. Si se borra, el jugador queda con la cara normal.

Sirve igual para una persona o para una IA: se le pasa este archivo, el `.json` del jugador y sus fotos o láminas.

## 1. Las medidas (`<id>.json`)

Se toman de una foto **de frente** y otra **de perfil**, sin inclinar la cabeza. Todo se divide por la **distancia entre las dos pupilas** en esa misma foto; así no importa el tamaño de la imagen. Ejemplo: si entre pupilas hay 128 píxeles y de los ojos al mentón hay 257, `menton` es 257 / 128 = 2,0.

| Nombre | Qué se mide | Normal | Rango |
|---|---|---|---|
| `nariz` | de los ojos hacia abajo, a la base de la nariz | 0.69 | 0.5 a 0.9 |
| `boca` | de los ojos hacia abajo, a la línea entre los labios | 1.1 | 0.88 a 1.35 |
| `menton` | de los ojos hacia abajo, a la punta del mentón | 1.9 | 1.6 a 2.3 |
| `ceja` | de los ojos hacia arriba, al centro de la ceja | 0.27 | 0.12 a 0.4 |
| `frente` | de los ojos hacia arriba, a donde nace el pelo | 1.02 | 0.75 a 1.3 |
| `narizAncho` | ancho total de la nariz | 0.59 | 0.45 a 0.75 |
| `bocaAncho` | ancho total de la boca | 0.84 | 0.65 a 1.1 |
| `labios` | alto de los dos labios juntos | 0.24 | 0.12 a 0.5 |
| `ancho` | ancho de la cara a la altura de los ojos, sin orejas | 2.22 | 1.95 a 2.5 |
| `mandibula` | ancho de la cara a la altura de la boca | 1.95 | 1.6 a 2.25 |
| `mentonAncho` | ancho del mentón | 0.85 | 0.55 a 1.1 |
| `orejas` | de la punta de una oreja a la otra | 2.85 | 2.4 a 3.4 |
| `narizSale` | de perfil: cuánto sale la punta desde la raíz de la nariz | 0.38 | 0.25 a 0.6 |
| `labioSale` | de perfil: cuánto salen los labios, desde la misma raíz | 0.15 | 0 a 0.35 |
| `mentonSale` | de perfil: cuánto sale el mentón, desde la misma raíz | 0.07 | -0.1 a 0.3 |
| `puente` | de perfil: hueso de la nariz (0 recto) | 0 | -0.05 a 0.08 |
| `apertura` | ojos más abiertos o cerrados | 1 | 0.6 a 1.15 |
| `caida` | positivo: el ojo cae hacia afuera | 0 | -0.6 a 0.6 |

Lo pintado:

| Nombre | Qué es | Valores |
|---|---|---|
| `ojos`, `labio`, `cejaColor` | color. `labio` vacío sale de la piel; `cejaColor` vacío, del pelo | `#rrggbb` o `""` |
| `cejaGrosor` | grosor y fuerza de la ceja | 0 a 1.6 |
| `bigote`, `perilla`, `mejillas` | barba en cada zona: 0 nada, 0.4 de tres días, 1 llena | 0 a 1 |
| `patillas`, `pecas`, `rubor` | cuánto se nota | 0 a 1 |

Lo que no se escribe toma el valor normal. Color de pelo, gorro, vincha y ropa están en `src/juego/jugadores.ts`.

### El corte de pelo (`corte`)

`rapado`, `alras`, `ralo`, `corto`, `medio`, `copete`, `raya`, `flequillo`, `atras`, `largo`, `mono`, `cola`, `ondas`, `rizado`, `rulos`, `afro` o `crespo`. La tabla está en `CORTES`, en `src/figura/rostro.ts`; el color va en `jugadores.ts`.

### Cómo se arma la cabeza

La cabeza es la malla humana de MakeHuman (dominio público, CC0). `src/figura/calzar.ts` mezcla sus 217 rasgos hasta acercarse a las medidas de este archivo. Para cambiar la malla o los pelos: `node herramientas/cabeza.mjs`.

### Caras medidas punto por punto

Si el archivo trae `puntos`, la forma sale de ahí: son 468 puntos de la cara (los de MediaPipe Face Mesh) medidos en la lámina del jugador, y cuánto se corre cada uno (x, y, z, en décimas de milímetro) desde la cabeza común de `cabeza.json`. En ese caso las medidas de la primera tabla no se usan, salvo `frente`. Para volver a las medidas de la tabla, se borra `puntos`. Para medir de nuevo, los pasos están arriba de `herramientas/cara.mjs`.

| Nombre | Qué es |
|---|---|
| `piel`, `barbaColor` | color de la piel y de la barba (vacío: del pelo) |
| `quijada` | barba en el borde de la mandíbula, 0 a 1 |
| `volumen`, `pelo` | del pelo anterior; ya no cambian el peinado. Se usa `corte` |

## 2. Revisar

1. `npm run dev` y abrir `http://localhost:5173/ver.html?retrato=alcaraz&v=0,90,40&col=3` (frente, perfil y tres cuartos). Con `&sin` se le quita gorro y vincha. Con varios `id` separados por coma se comparan.
2. `npx vitest run tests/caras.test.ts`: avisa si un nombre está mal escrito, si un valor se sale del rango o si la cabeza se dobla.

3. La miniatura de la pantalla de elegir es una foto guardada en `src/ui/caras/<id>.webp`. Se rehace con `herramientas/fotos-tira.mjs` (las instrucciones están arriba del archivo).

## Texto listo para pedírselo a otra IA

> Te paso `LEEME.md`, `<id>.json` y fotos de frente y de perfil. Mide la cara como explica la tabla y devuélveme solo el `<id>.json` completo, con los mismos nombres y dentro de los rangos.
