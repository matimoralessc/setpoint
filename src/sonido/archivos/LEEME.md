# Sonidos

Deja aquí los archivos (mp3, ogg, m4a, wav o webm) con estos nombres. Para tener varias versiones, agrega un número: `golpe-1.mp3`, `golpe-2.mp3`. Lo que falte simplemente no suena. Después: `npm run build` y publicar.

| Nombre | Cuándo suena |
|---|---|
| `golpe` | Cualquier golpe, si no hay uno más específico |
| `golpe-suave`, `golpe-fuerte`, `golpe-cortado` | Según la fuerza y el tipo de golpe |
| `saque`, `volea`, `smash` | Esos golpes |
| `bote` | Cualquier bote, si no hay uno por cancha |
| `bote-arcilla`, `bote-pasto`, `bote-dura` | Bote según la cancha |
| `red` | La pelota toca la red |
| `arbitro-fuera`, `arbitro-falta`, `arbitro-doble-falta`, `arbitro-let` | Voz del árbitro |
| `arbitro-game`, `arbitro-set`, `arbitro-partido` | Voz del árbitro al cerrar |
| `aplauso` | Al terminar un punto largo o un winner |
| `paso-arcilla`, `paso-pasto`, `paso-dura` | Cada pisada; si falta una cancha se usa la de arcilla con otro tono |
| `murmullo` | Público de fondo, en vuelta continua de 4,5 s |
| `juez-fifteen-love`, `juez-deuce`, `juez-advantage`, `juez-game`, `juez-game-set`, `juez-game-set-match`… | El juez cantando los puntos en inglés, primero el puntaje del que saca |
| `juez-nombre-<jugador>` | El apellido, después de `game`, `advantage` y las demás. Un jugador nuevo necesita el suyo |
| `juez-out`, `juez-fault`, `juez-double-fault`, `juez-let-first-service`, `juez-let-second-service`, `juez-correction` | Llamadas del juez |
| `juez-time`, `juez-quiet-please`, `juez-thank-you` | Al empezar y en puntos importantes |
| `juez-zero`, `juez-one`… hasta `juez-twenty`, y `juez-all` | Puntaje del tie-break |
| `juez-break-point`, `juez-set-point`, `juez-match-point` | Antes de esos puntos |
| `linea-<voz>-out`, `-fault`, `-net` | Jueces de línea. Cada partido usa dos voces al azar, una por lado |
| `presentador-…` | Presentación antes del partido: torneo, ronda y jugadores. Se bajan solo al usarse |
| `aplauso-corto`, `aplauso-largo`, `publico-ooh`, `publico-gasp`, `publico-risas`, `murmullo-a-silencio`, `ovacion-final`, `grito-…` | Público, según cómo termina el punto |
| `quejido-suave`, `-medio`, `-fuerte` | A veces, según el esfuerzo |
| `marco-raqueta`, `cinta-red` | Golpe muy mal dado, y pelota que toca la cinta |
| `desliza-<cancha>` | Zapatilla que resbala. Si falta, el juego fabrica uno |
| `ojo-de-halcon` | Al empezar la revisión. Si falta, el juego fabrica uno corto |

Conviene que cada archivo empiece sin silencio y pese menos de 100 KB. Todo el juego publicado pesa unos 6 MB; conviene no crecer mucho más.
