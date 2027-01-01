import type { Ficha } from '../jugadores';
import { suerteDe } from '../nivel';
import { REAL } from '../puntos';
import { tablaDe } from '../calendario';
import type { Carrera, Cuentas } from '../carrera';
import { chance, ranking, rival, semana, type Temporada } from '../tour';
import { hitos } from './diario';
import { metaAlDia } from './metaano';
import { gira, mil, profe, vale, version, type Frase } from './prensa';
import type { Carta, Efecto, Mundo, Promesa } from './tipos';
import { aplicar, contar, nombrePersona, ponerEstado, type Compromiso, type Rival, type Vida } from './vida';

const van = (m: Mundo) => m.contraRival.join('-'), juntos = (m: Mundo) => m.contraRival[0] + m.contraRival[1], sano = (m: Mundo) => !!m.rival && !m.lesion, letra = (s: string) => s[0].toUpperCase() + s.slice(1);
const recien = (m: Mundo, gane: boolean) => !!m.rival && m.ultimo?.apellido === m.rival && m.ultimo.hace === 0 && m.ultimo.gane === gane, toca = (m: Mundo) => !!m.rival && !!m.contra?.esRival, aqui = (m: Mundo) => !!m.rival && !toca(m) && m.hace('rv-aqui') < 1;
/** Como gira, pero cambia con cada partido entre los dos y con cada rival, no con el ano: no se lee lo mismo dos veces seguidas. */
const duelo = (...l: Frase[]) => (m: Mundo) => { const f = l[(juntos(m) + [...(m.rival ?? '')].reduce((s, x) => s + x.charCodeAt(0), 0) + (m.hizo('giro') ? Math.abs(m.hace('giro') - m.va) : 0)) % l.length]; return typeof f === 'string' ? f : f(m); };
const AFINA: Record<string, string> = { derecha: 'derecha', 'revés': 'reves', saque: 'saque', resto: 'resto', volea: 'volea', slice: 'slice', toque: 'toque' };
const POR_DONDE: Record<string, string> = { derecha: 'Por la derecha', 'revés': 'Por el revés', saque: 'En tu segundo saque', resto: 'Sacándote abierto', volea: 'Haciéndote volear', slice: 'Con la pelota baja', toque: 'Trayéndote a la red' };
const PUESTOS = [1200, 800, 500, 350, 250, 180, 130, 100, 75, 50, 30, 20, 10, 5, 3, 1], proximo = (q: number) => PUESTOS.find((n) => n <= q * 0.82) ?? 1;
/** Donde se verian si los dos siguen ganando. Lo deja anotado verRival. */
const donde = (m: Mundo) => ['la final', 'la semifinal', 'cuartos', 'octavos'].find((_, k) => m.hace(`rv-en-${k}`) < 1);
const apuesta = (id: string, reto: Promesa['reto'], semanas: number, texto: string, bien: Efecto, mal: Efecto, diceBien: string, diceMal: string): Promesa => ({ id: `rv-${id}`, a: 'rival', texto, reto, semanas, bien, mal, diceBien, diceMal });

/** Lo que se pone el que pierde el proximo partido entre los dos: lo que propone, y como se cuenta si pierde el o si pierdes tu. */
const PRENDA = (m: Mundo) => [
  ['entrena una semana con la polera del otro. Con el apellido atrás.', 'Entrenó cinco días con tu apellido en la espalda. Las fotos dieron la vuelta.', 'La polera te la pusiste tú. Cinco días con su apellido en la espalda.'],
  ['usa la visera del otro un mes entero. En las fotos también.', 'Un mes con tu visera puesta. Hasta los pasapelotas lo saludaban por tu nombre.', 'Un mes con su visera. Te quedaba bien, y eso fue lo peor.'],
  ['anda un mes con la bufanda del club del otro. Aunque haga calor.', 'Un mes con la bufanda de tu club. En la playa también, y hay fotos.', 'Un mes con la bufanda de su club. Hacía treinta grados y cumpliste igual.'],
  ['va a la próxima premiación con la corbata que elija el otro.', 'Fue a la premiación con tu corbata de patos. Salió en todas las fotos.', 'Fuiste a la premiación con su corbata de frutillas. Tu mamá preguntó si estabas bien.'],
  ['viaja con la chaqueta del otro, la del apellido en la espalda. Aeropuerto incluido.', 'Pasó tres aeropuertos con tu apellido en la espalda. Firmó dos autógrafos con tu nombre.', 'Tres aeropuertos con su apellido en la espalda. Una señora te pidió una foto creyendo que eras él.'],
][version(m, 5)];
/** Lo que paga el que llega menos lejos en un torneo. Cambia cada tantas semanas, y en la misma semana se pide y se cobra lo mismo. */
const turno = (va: number) => Math.floor(va / 20) % 4;
const LEJOS = [
  { pide: 'lava la ropa de los dos. Con los calcetines.', dice: 'Te contesta con una foto de su bolso. Es enorme.', empate: 'Empataron en la apuesta: lavan los dos, y nadie sabe separar los blancos.', gana: 'Llegaste más lejos. Te devolvió la ropa doblada, y una polera rosada que antes era blanca.', pierde: 'Llegó más lejos que tú. Lavas la ropa de los dos mientras él supervisa sentado.' },
  { pide: 'le sube el desayuno al otro. Con jugo.', dice: 'Te manda su pedido completo, con un dibujo del huevo.', empate: 'Empataron en la apuesta: desayunan juntos, y los dos querían el último pan.', gana: 'Llegaste más lejos. Tocó tu puerta a las ocho: huevos, jugo y una flor de plástico del pasillo.', pierde: 'Llegó más lejos que tú. Le subiste la bandeja por la escalera y no se cayó casi nada.' },
  { pide: 'carga los bolsos de los dos hasta el próximo aeropuerto.', dice: 'Te manda una foto de sus bolsos. Son cuatro, y uno es de puras zapatillas.', empate: 'Empataron en la apuesta: cada uno cargó lo del otro, y pesaba lo mismo.', gana: 'Llegaste más lejos. Te cargó los bolsos hasta el aeropuerto y no dijo nada hasta la escalera.', pierde: 'Llegó más lejos que tú. Cargaste todos los bolsos. Él llevaba un café.' },
  { pide: 'le ordena el bolso al otro. Con todo lo que haya adentro.', dice: 'Contesta que vayas comprando guantes.', empate: 'Empataron en la apuesta: cada uno ordenó el suyo, por primera vez en meses.', gana: 'Llegaste más lejos. Tu bolso quedó ordenado por colores, y aparecieron tres calcetines perdidos.', pierde: 'Llegó más lejos que tú. Le ordenaste el bolso entero. Al fondo había una muñequera tuya.' },
];

/** Todo lo del rival parte con rv-: si cambia el rival, sus marcas, citas y apuestas se borran juntas. */
export const RIVAL: Carta[] = [
  // El primer roce
  {
    id: 'rv-roce-perdi', de: 'rival', cuando: 'despues', peso: 20, cada: 40, si: (m) => recien(m, false) && !m.hizo('rv-roce'),
    texto: (m) => `${m.contraRival[1] > 1 ? `Van ${m.contraRival[1]} que te gano.` : 'Buen partido.'} Ya sé por dónde jugarte cuando estás apurado. ¿Te lo digo o lo descubres solo?`,
    salidas: [
      { t: 'Dímelo. No me da vergüenza', da: (m) => ({ conf: { rival: 8 }, animo: -4, estado: [AFINA[m.flojo] ?? 'resto', 3], marca: 'rv-roce', vuelve: { carta: 'rv-apuesta-ganar', entre: [4, 9] } }), dice: (m) => `"${POR_DONDE[m.flojo] ?? 'Por el revés'}, siempre". Duele leerlo, pero esa semana entrenas justo eso.` },
      { t: 'Prefiero darte la sorpresa', da: { conf: { rival: -7 }, animo: 5, marca: 'rv-roce', vuelve: { carta: 'rv-apuesta-cruce', entre: [4, 9] } }, dice: 'Te contesta con un reloj. Los dos saben que se van a volver a ver.' },
    ],
  },
  {
    id: 'rv-roce-gane', de: 'rival', cuando: 'despues', peso: 20, cada: 40, si: (m) => recien(m, true) && !m.hizo('rv-roce'),
    texto: 'Hoy me ganaste bien. No te acostumbres: cuando te fuiste, yo volví a entrar a la cancha.',
    salidas: [
      { t: 'Yo también volví', da: { conf: { rival: -5 }, energia: -6, xp: 5, marca: 'rv-roce', vuelve: { carta: 'rv-apuesta-ronda', entre: [4, 9] } }, dice: 'Era mentira hasta que lo escribiste. Diez minutos después estabas sacando de nuevo.' },
      { t: 'Avísame y entrenamos juntos', da: { conf: { rival: 10, entrenador: -5 }, marca: 'rv-roce', vuelve: { carta: 'rv-apuesta-cruce', entre: [4, 9] } }, dice: (m) => `Acepta al tiro. A ${profe(m)} no le gusta nada mostrarle tus cartas.` },
    ],
  },
  {
    id: 'rv-roce-hoja', de: 'rival', cuando: 'semana', peso: 9, cada: 40, si: (m) => sano(m) && !m.hizo('rv-roce') && juntos(m) > 0,
    texto: gira(
      'Nos anotaron en la misma cancha de entrenamiento, a la misma hora. Uno de los dos tiene que correrse.',
      'Queda un solo tarro de pelotas nuevas y somos dos. El que atiende dijo que lo conversáramos y se fue a almorzar.',
      'Llovió toda la noche y hay una sola cancha seca. Yo traje la escoba, tú también. ¿Cómo lo hacemos?',
      'La máquina de pelotas da un solo turno y los dos pusimos la moneda. Ya está tirando, y no sabe a quién.',
      'Los dos pedimos la cancha del fondo, la que no se ve desde la cafetería. El encargado dice que lo arreglemos entre nosotros.',
    ),
    salidas: [
      { t: 'Mitad y mitad, y peloteamos', da: { conf: { rival: 9 }, energia: -5, xp: 4, marca: 'rv-roce', vuelve: { carta: 'rv-apuesta-ronda', entre: [4, 9] } }, dice: gira(
        'Terminan jugando un set. Nadie dice el resultado en voz alta.',
        'Una pelota y media cada uno. La tercera quedó al medio, y con esa jugaron dos horas.',
        'Barrieron callados, cada uno su lado. Después pelotearon hasta que volvió a llover.',
        'Una pelota cada uno, hasta que la máquina se atoró. Siguieron solos, y fue mejor.',
        'Hubo un punto de treinta y dos golpes, sin ningún testigo. Los dos dicen que lo ganaron.',
      ) },
      { t: 'Yo llegué primero', da: { conf: { rival: -9 }, xp: 5, marca: 'rv-roce', vuelve: { carta: 'rv-apuesta-cruce', entre: [4, 9] } }, dice: gira(
        'Se queda mirando toda tu práctica desde la reja. Entrenas mejor que nunca.',
        'Se va con las viejas, sin pelo. Igual le pega tan fuerte que lo escuchas desde tu cancha.',
        'Espera su turno sentado en un balde. Cuando sales, la cancha está más seca y te da las gracias.',
        'Se sentó al lado a contar tus errores en voz alta. A la media hora ya no tenía qué decir.',
        'Se fue a la cancha de la cafetería y jugó para el público. Tú trabajaste el doble, sin que te viera nadie.',
      ) },
    ],
  },
  // La apuesta
  {
    id: 'rv-apuesta-ganar', de: 'rival', cuando: 'semana', citada: true, cada: 30, si: sano,
    texto: gira(
      'Te propongo un trato: el primero que gane seis partidos. El otro junta las pelotas un día entero. Todas.',
      'Hoy junté doscientas pelotas solo y me acordé de ti. El primero que gane seis partidos no junta ninguna en un día entero. El otro, todas.',
      'Carrera a seis partidos ganados, desde hoy. El que llegue segundo junta las pelotas de los dos un día entero. Y sin suspirar.',
    ),
    salidas: [
      { t: 'Hecho. Trae canasto', da: { conf: { rival: 5 }, marca: 'rv-apuesta', promete: apuesta('gana', { tipo: 'ganar', n: 6 }, 16, 'Ganar 6 partidos antes que tu rival', { conf: { rival: 6, hinchas: 5 }, animo: 9 }, { conf: { rival: 4 }, animo: -6, energia: -5 }, 'Cumplió: juntó pelotas todo el martes y se quejó una sola vez, por la espalda.', 'Te ganó la apuesta. Juntas pelotas un día entero mientras él elige la música.') }, dice: 'Le sacan foto al acuerdo, escrito atrás de una boleta.' },
      { t: 'Yo cuento puntos, no partidos', da: { conf: { rival: -5, entrenador: 5 }, marca: 'rv-apuesta' }, dice: (m) => `Te manda un bostezo. ${profe(m)}, en cambio, respira con alivio.` },
    ],
  },
  {
    id: 'rv-apuesta-ronda', de: 'rival', cuando: 'semana', citada: true, cada: 30, si: sano,
    texto: gira(
      'Hagamos esto simple: el primero que llegue a una semifinal elige el restaurante. El otro paga.',
      'Tengo hambre y una idea. El primero que juegue una semifinal come gratis. El otro paga, con postre y propina.',
      'Según yo, me debes una comida. Según tú, no. Que decida la cancha: el primero en una semifinal elige dónde, y paga el otro.',
    ),
    salidas: [
      { t: 'Voy buscando los más caros', da: (m) => ({ conf: { rival: 5 }, marca: 'rv-apuesta', promete: apuesta('semi', { tipo: 'ronda', falta: 2 }, 16, 'Llegar a una semifinal antes que tu rival', { conf: { rival: 7 }, animo: 8, energia: 6 }, { plata: -vale(m, 0.5, 160), conf: { rival: 6 } }, 'Pagó él, y pidió postre para la mesa. Se te olvidó por un rato que son rivales.', 'Llegó primero. Pagas tú, y pidió dos veces la carne.') }), dice: gira(
        (m) => `Queda anotado. ${profe(m)} pregunta si hay otro puesto en esa mesa.`,
        'Te manda tres direcciones al tiro. Las tres tienen mantel.',
        '"Empieza a ahorrar", contesta. Tú ya estabas mirando la carta.',
      ) },
      { t: 'En la cancha, no en la mesa', da: { conf: { rival: -4 }, animo: 5, marca: 'rv-apuesta', vuelve: { carta: 'rv-apuesta-cruce', entre: [3, 8] } }, dice: 'Lo piensa un segundo. "Mejor todavía", contesta.' },
    ],
  },
  {
    id: 'rv-apuesta-cruce', de: 'rival', cuando: 'semana', citada: true, cada: 30, si: sano,
    texto: (m) => `${juntos(m) ? `Vamos ${van(m)}. ` : ''}En el próximo, el que pierda ${PRENDA(m)[0]}`,
    salidas: [
      { t: 'Ándate probando la mía', da: (m) => ({ conf: { rival: -4, hinchas: 5 }, marca: 'rv-apuesta', promete: apuesta('cruce', { tipo: 'vencer', a: 'rival' }, 48, 'Ganarle a tu rival el próximo partido', { conf: { rival: 5, hinchas: 8 }, animo: 10 }, { conf: { rival: 6 }, animo: -5 }, PRENDA(m)[1], PRENDA(m)[2]) }), dice: duelo('Te contesta con su talla. Alguien lo filtró, y los hinchas ya piden fecha.', 'Acepta al tiro. Tu hermana ya le está buscando la más fea del clóset, y los hinchas votan.') },
      { t: 'No me queda bien tu color', da: { conf: { rival: 6, hinchas: -4 }, marca: 'rv-apuesta' }, dice: duelo('Se ríe. La apuesta se cae, pero desde ese día se saludan distinto.', 'Contesta que a él tampoco le queda bien el tuyo. Por primera vez están de acuerdo en algo.') },
    ],
  },
  {
    id: 'rv-apuesta-lejos', de: 'rival', cuando: 'llegada', peso: 8, cada: 20, si: (m) => aqui(m) && m.hizo('rv-roce') && m.hace('rv-apuesta') > 6,
    texto: (m) => { const d = donde(m); return `${d ? `Vi el cuadro: si los dos ganamos, nos toca en ${d}.` : 'Estamos los dos en el cuadro.'} El que llegue menos lejos ${LEJOS[turno(m.va)].pide}`; },
    salidas: [
      { t: 'Trato hecho. Anda ensayando', da: { conf: { rival: 4 }, animo: 4, estado: ['presion', 1], marca: 'rv-lejos' }, dice: (m) => LEJOS[turno(m.va)].dice },
      { t: 'Este torneo lo juego callado', da: { conf: { entrenador: 5, rival: -4 } }, dice: (m) => `Sigue tus resultados igual, y tú los suyos. ${profe(m)} está de acuerdo contigo, por una vez.` },
    ],
  },
  {
    id: 'rv-apuesta-puesto', de: 'rival', cuando: 'semana', peso: 4, cada: 60, si: (m) => sano(m) && m.hizo('rv-roce') && m.hizo('rv-atras') && m.puesto > 3 && m.hace('rv-apuesta') > 12,
    texto: gira(
      (m) => `Estoy mirando el ranking. ¿Quién llega primero al puesto ${mil(proximo(m.puesto))}? El que pierda se levanta a las seis a trotar con el otro.`,
      (m) => `Vamos los dos para el mismo lado. Carrera hasta el puesto ${mil(proximo(m.puesto))}. El que llegue segundo sale a trotar con el otro, a las seis. De la mañana.`,
    ),
    salidas: [
      { t: 'Pon el despertador', da: (m) => ({ conf: { rival: 5 }, marca: 'rv-apuesta', promete: apuesta('puesto', { tipo: 'puesto', n: proximo(m.puesto) }, 26, `Llegar al puesto ${mil(proximo(m.puesto))} antes que tu rival`, { conf: { rival: 6, hinchas: 6 }, animo: 8, xp: 5 }, { conf: { rival: 5 }, energia: -8, xp: 3 }, 'Llegaste primero. A las seis lo tienes en la puerta, con cara de sueño y dos cafés.', 'No llegaste primero. Seis de la mañana, frío y él adelante, trotando de espaldas.') }), dice: 'Pone fecha: medio año. Ya eligió hasta el cerro.' },
      { t: 'El ranking lo miro en diciembre', da: { conf: { rival: -4 }, animo: 4, marca: 'rv-apuesta' }, dice: 'Un peso menos. Esa noche miraste la lista dos veces, pero sin apostar.' },
    ],
  },
  // Antes de jugar contra el
  {
    id: 'rv-antes-saludo', de: 'rival', cuando: 'antes', peso: 8, cada: 26, si: (m) => toca(m) && m.hizo('rv-roce') && m.contra!.falta > 0,
    texto: duelo(
      (m) => `Otra vez tú y yo.${juntos(m) ? ` Vamos ${van(m)}.` : ''} Te aviso al tiro: ${m.hizo('rv-gane') ? 'hoy cambié el plan' : 'lo de la última vez me gustó, así que voy con lo mismo'}.`,
      (m) => `Nos toca de nuevo${juntos(m) ? ` y vamos ${van(m)}` : ''}. ${m.hizo('rv-gane') ? 'Traigo un plan nuevo, escrito a mano' : 'Traigo el mismo plan de la otra vez, que me funcionó'}. ¿Y tú?`,
    ),
    salidas: [
      { t: 'Yo cambié el mío', da: { conf: { rival: -4 }, estado: ['confianza', 1], animo: -3 }, dice: 'Entras convencido y un poco acelerado. No tenías otro plan, pero ahora sí.' },
      { t: 'Yo vengo a jugar lo mío', da: { conf: { entrenador: 6, hinchas: -4 } }, dice: (m) => `Es lo que ${profe(m)} te viene diciendo hace meses. Lo escuchó y no hizo ningún comentario, para no echarlo a perder.` },
      { t: 'Suerte. Nos vemos en la red', da: { conf: { rival: 7, hinchas: -4 }, energia: 3 }, dice: 'Se dan la mano antes de entrar. Hay hinchas que querían más pimienta.' },
    ],
  },
  {
    id: 'rv-antes-foco', de: 'entrenador', cuando: 'antes', peso: 8, cada: 26, si: (m) => toca(m) && m.hizo('rv-roce') && m.contraRival[1] > 0,
    texto: duelo(
      (m) => `Contra ${m.rival} siempre juegas con el marcador en la cabeza: ${van(m)}. Hoy elige una sola cosa en que pensar. Una.`,
      (m) => `Con ${m.rival} al frente juegas tres partidos a la vez: el anterior, el de hoy y el próximo. Piensa en una sola cosa. ¿En cuál?`,
    ),
    salidas: [
      { t: 'En mi saque', da: { estado: ['saque', 1], conf: { entrenador: 4 } }, dice: 'Repites el lanzamiento con los ojos cerrados. Lo demás queda afuera.' },
      { t: 'En mis piernas', da: { estado: ['piernas', 1], conf: { entrenador: 4 } }, dice: 'Saltas la cuerda hasta que se te olvida el nombre del otro.' },
      { t: 'En ganarle, nada más', da: { animo: 7, conf: { entrenador: -5, hinchas: 4 } }, dice: 'Suspira. Pero nunca te había visto entrar con esa cara.' },
    ],
  },
  {
    id: 'rv-antes-gente', de: 'hinchas', firma: 'La galería', cuando: 'antes', peso: 8, cada: 40, si: (m) => toca(m) && m.hizo('rv-roce') && juntos(m) > 1,
    texto: duelo(
      (m) => `Hicimos un lienzo para hoy: "${m.apellido} contra ${m.rival}, capítulo ${juntos(m) + 1}". ¿Lo colgamos detrás de tu banca?`,
      (m) => `Pintamos un marcador gigante del duelo: ${van(m)}. Quedó un poco chueco, pero se lee desde el estacionamiento. ¿Lo colgamos detrás de tu banca?`,
      'Pintamos un telón con las dos caras. Se acabó la pintura y quedaron los dos verdes. ¿Lo colgamos detrás de tu banca?',
    ),
    salidas: [
      { t: 'Detrás de la suya, mejor', da: { conf: { hinchas: 9, rival: -8 } }, dice: duelo('Lo lee cada vez que va a sentarse. La tercera vez ya le dio risa.', 'Lo mira en cada cambio de lado. A mitad de partido pidió que lo enderezaran.', 'Se vio pintado de verde y pidió una foto. Igual entró con el ceño apretado.') },
      { t: 'Cuélguenlo, que lo vea yo', da: { conf: { hinchas: 6 }, animo: 6, estado: ['presion', 1] }, dice: duelo('Se ve precioso. También se ve cada vez que fallas una fácil.', 'Lo ves en cada cambio de lado. Ya te sabes de memoria dónde quedó chueco.', 'Te miras de verde toda la tarde. En los puntos importantes, hasta te aconsejas.') },
      { t: 'Guárdenlo para otro día', da: { conf: { hinchas: -4, entrenador: 4, rival: 4 } }, dice: duelo('Lo enrollan con pena. Entras a la cancha sin ruido en la cabeza.', 'Lo guardan debajo de los asientos. Hoy el marcador parte en cero, como todos.', 'Lo doblan todavía mojado. Entras tranquilo, y los dos verdes se quedan en la bodega.') },
    ],
  },
  // El partido grande
  {
    id: 'rv-grande', de: 'rival', cuando: 'antes', peso: 20, cada: 40, si: (m) => toca(m) && m.hizo('rv-roce') && !m.hizo('rv-grande') && (m.contra!.falta < 2 || juntos(m) > 3),
    texto: duelo(
      (m) => `${letra(m.contra?.ronda ?? 'otra vez')}, tú y yo${juntos(m) ? `, y vamos ${van(m)}` : ''}. Este es de los que uno cuenta después. Pase lo que pase, no me des la mano a medias.`,
      (m) => `${juntos(m) ? `Vamos ${van(m)} y ahora nos` : 'Nos'} vemos ${m.contra ? `en ${m.contra.ronda}` : 'otra vez'}. Llevo dos días pensando en este partido. Gane quien gane, la mano se da entera.`,
      (m) => `Me preguntaron si quería las cuerdas de siempre o las de los partidos importantes. Pedí las otras. Hoy jugamos ${m.contra?.ronda ?? 'de nuevo'}, tú y yo. Cuando termine, la mano como corresponde.`,
      (m) => `Llegué tres horas antes y la cancha ya tenía gente. Vinieron a vernos a los dos.${juntos(m) ? ` Vamos ${van(m)}.` : ''} Gane quien gane, nos damos la mano mirándonos.`,
    ),
    salidas: [
      { t: 'Cuando gane te la doy entera', da: { conf: { rival: -8, hinchas: 8 }, marca: 'rv-grande', promete: apuesta('grande', { tipo: 'vencer', a: 'rival' }, 2, 'Ganarle a tu rival el partido grande', { conf: { hinchas: 8, rival: -4 }, animo: 12 }, { conf: { hinchas: -5 }, animo: -8 }, 'Le diste la mano entera, como dijiste. Él también apretó fuerte.', 'Ganó él. Y te dio la mano entera, sin decir una palabra.') }, dice: duelo('Lo dijiste frente a dos cámaras. Ahora hay que jugarlo.', 'Se rio por la nariz. Adentro ya no se va a reír nadie.', 'Un camarógrafo te pidió que lo repitieras más cerca. Lo repetiste.', 'Se quedó mirándote la mano. Después se fue a calentar el doble.') },
      { t: 'Te la doy ahora, por si acaso', da: { conf: { rival: 9, hinchas: -4 }, animo: 4, marca: 'rv-grande' }, dice: duelo('Se la das ahí mismo, en el pasillo. Los dos tienen la mano fría.', 'Se la diste en el ascensor. Duró dos pisos.', 'Se dieron la mano entre los bolsos. Un niño aplaudió, y eso que no había empezado nada.', 'Fue un apretón corto. Después cada uno se secó la mano en la polera.') },
      { t: 'Hoy no contesto mensajes', da: { conf: { rival: -4, entrenador: 5 }, estado: ['mente', 1], marca: 'rv-grande' }, dice: duelo((m) => `Teléfono apagado, audífonos puestos. ${m.equipo.entrenador ? `${profe(m)} cierra la puerta por fuera.` : 'Don Lalo llamó tres veces y se alegró de que no contestaras.'}`, 'El teléfono quedó adentro de una zapatilla. Por una hora no existió nadie más.', 'Silencio total. Hasta la música la pusiste bajita.', 'El mensaje quedó leído y sin respuesta. Hoy se contesta con la raqueta.') },
    ],
  },
  // Despues de jugar contra el
  {
    id: 'rv-gane-nervio', de: 'rival', cuando: 'despues', peso: 16, cada: 44, si: (m) => recien(m, true) && m.hizo('rv-roce'),
    texto: duelo(
      'Bien ganado. Pregunta seria: al final, ¿estabas nervioso? Porque yo sí.',
      'Te felicito. Dime la verdad: en el último juego, ¿te temblaba algo? A mí me costó hasta dar el bote.',
      'Buen partido. En el último cambio de lado me puse la toalla al revés. ¿A ti también te pesaba la raqueta, o era yo no más?',
      'Felicitaciones. Tengo una apuesta con mi encordador: dice que al final estabas tranquilo, y yo digo que no. ¿Quién gana?',
    ),
    salidas: [
      { t: 'Me temblaba hasta la visera', da: { conf: { rival: 11, entrenador: -5 }, animo: 3 }, dice: duelo((m) => `Se ríen los dos. ${profe(m)}, menos: eso no se le cuenta al que te va a tocar de nuevo.`, (m) => `Resulta que temblaban los dos. ${profe(m)} no le vio la gracia a que lo contaras.`, (m) => `Te mandó una foto de la toalla. ${profe(m)} vio el mensaje y te escondió el teléfono.`, (m) => `Ganó la apuesta y almorzó gratis. ${profe(m)} dice que esas cosas no se cuentan.`) },
      { t: 'Ni un poco', da: { conf: { rival: -6 }, estado: ['confianza', 2] }, dice: duelo('No te cree. Pero la próxima vez va a mirarte la mano, y eso ya es algo.', 'Contestó "ya, claro". Se quedó con la duda, y la duda juega para ti.', 'Te cree la mitad. Con esa mitad ya entra pensando, y a ti te sirve.', 'Perdió la apuesta y pagó el almuerzo. Se quedó pensando todo el postre.') },
    ],
  },
  {
    id: 'rv-gane-video', de: 'rival', cuando: 'despues', peso: 16, cada: 44, si: (m) => recien(m, true) && m.hizo('rv-roce') && m.contraRival[0] > 1,
    texto: duelo(
      (m) => `Vamos ${van(m)}. Hoy vi el video en el bus. Dos veces. Encontré algo y no te voy a decir qué.`,
      (m) => `Vamos ${van(m)}. Repasé el partido entero en el bus, con el chofer opinando. Encontré algo bueno y no te lo voy a contar.`,
      (m) => `Vamos ${van(m)}. Le conté el partido completo al chofer del taxi. En el segundo semáforo los dos vimos lo que estás haciendo. No te digo qué es.`,
      (m) => `Vamos ${van(m)}. Vine mirando el video en el bus y se me pasó el paradero. Me tuvo que avisar el chofer. Encontré algo, eso sí.`,
    ),
    salidas: [
      { t: 'Entonces lo busco yo', da: { xp: 6, energia: -5, conf: { rival: 4 } }, dice: duelo('Te quedas hasta tarde con el video. Encuentras tres cosas. ¿Cuál será la de él?', 'Viste el partido entero sin sonido. Encontraste dos cosas tuyas y una mancha en la pantalla.', 'Encontraste algo raro en tus pies y lo arreglaste esa misma semana.', 'Viste el partido tres veces, la última en cámara lenta. Era tu hombro, que avisa.') },
      { t: 'Mándame saludos al chofer', da: { conf: { rival: -7, hinchas: 5 }, animo: 5 }, dice: duelo('La respuesta se hizo conocida. Él la guardó, seguro.', 'El chofer mandó saludos de vuelta. Va con un cartel tuyo en el parabrisas.', 'El del taxi mandó saludos de vuelta. Dice que la próxima vez va contigo.', 'El saludo llegó, y el bus entero lo celebró. A uno de los pasajeros se le hizo largo el viaje.') },
    ],
  },
  {
    id: 'rv-gane-remonta', de: 'rival', cuando: 'despues', peso: 20, cada: 40, si: (m) => recien(m, true) && m.hizo('rv-roce') && m.ultimo!.remontada,
    texto: duelo(
      'Lo tenía ganado. Todavía no entiendo cómo se me fue. ¿Tú en qué momento supiste?',
      'Ya estaba pensando en la cena. Me pasa una sola vez al año, y me tocó contigo. ¿En qué momento te diste cuenta de que se podía?',
    ),
    salidas: [
      { t: 'Cuando miraste a tu palco', da: { conf: { rival: -8 }, estado: ['confianza', 3] }, dice: duelo('Silencio largo. La próxima vez no va a mirar a nadie.', 'Te dejó en visto un día entero. La próxima vez no va a invitar a nadie al palco.') },
      { t: 'Nunca. Iba punto por punto', da: { conf: { rival: 9, entrenador: -5 }, animo: 4 }, dice: duelo('"Eso me sirve", contesta. Acabas de ayudar al que más te cuesta ganarle.', '"Punto por punto", repite, y lo anota. Le acabas de regalar la mejor parte de tu día.') },
    ],
  },
  {
    id: 'rv-perdi-mano', de: 'rival', cuando: 'despues', peso: 16, cada: 44, si: (m) => recien(m, false) && m.hizo('rv-roce') && !m.ultimo!.paliza,
    texto: duelo(
      (m) => `Hoy me tocó a mí. Vamos ${van(m)}. Pero tu ${m.fuerte} me tuvo sufriendo hasta el final.`,
      (m) => `Vamos ${van(m)}. Te lo digo una vez y no lo repito: con tu ${m.fuerte} así, hoy sufrí en cada punto.`,
      (m) => `Quedamos ${van(m)}. Salí de la cancha con un calambre en cada pierna, y eso es culpa tuya. Juega así siempre, menos conmigo.`,
      (m) => `Vamos ${van(m)}. Gané, pero me temblaba tanto la mano que me demoré una hora en firmar un autógrafo. Buen partido.`,
    ),
    salidas: [
      { t: 'La próxima sufres el doble', da: { conf: { rival: -5 }, xp: 5, animo: -3 }, dice: duelo('Y te pasas la semana dándole vueltas: capaz que lo dijo para que no miraras lo que falló.', 'Contestó que ya sacó la calculadora. Esa semana no te fuiste de la cancha hasta que apagaron la luz.', 'Te mandó una foto con las piernas en un balde de hielo. Esa semana le metiste el doble a todo.', 'Ya tiene con qué asustarse la próxima vez. Tú tienes con qué entrenar.') },
      { t: 'Gracias. Me hacía falta oírlo', da: { conf: { rival: 8, hinchas: -4 }, animo: 7 }, dice: duelo('Alguien publica el mensaje. A tus hinchas les habría gustado verte más picado.', 'Te sirvió más que un masaje. En la galería, eso sí, preferían verlos peleados.', 'Lo leíste dos veces y dormiste bien. A la galería le gusta más cuando se pican.', 'Perder así duele menos. Un hincha te pidió que por favor no le dieras las gracias a nadie.') },
    ],
  },
  {
    id: 'rv-perdi-racha', de: 'entrenador', cuando: 'despues', peso: 20, cada: 40, si: (m) => recien(m, false) && m.hizo('rv-roce') && m.contraRival[1] > m.contraRival[0] + 1,
    texto: duelo(
      (m) => `Con ${m.rival} vamos ${van(m)}. No es mala suerte: te está leyendo. O cambiamos algo, o cambiamos la cabeza con la que entras.`,
      (m) => `Vamos ${van(m)} con ${m.rival}. Antes de que tú le pegues, él ya va corriendo para el lado correcto. ¿Cambiamos el juego, o la cabeza?`,
      (m) => `Miré los números con ${m.rival}: ${van(m)}. Juegas bien media hora y después juegas a no perder. ¿Cambiamos el juego, o la cabeza?`,
    ),
    salidas: [
      { t: 'Cambiemos el juego', da: { conf: { entrenador: 6 }, energia: -8, estado: ['slice', 4] }, dice: duelo('Horas de pelotas bajas y cortadas. Va a tener que agacharse para la próxima.', 'Una semana entera cortando por debajo. A ti te duele la espalda, y a él le va a doler más.', 'Cambiaron una sola cosa: la altura. Ahora tu pelota le va a llegar a los cordones.') },
      { t: 'Cambiemos la cabeza', da: { animo: -4, estado: ['mente', 4] }, dice: duelo('Juegan los puntos finales una y otra vez, empezando siempre 0-40. Cansa por dentro.', 'Contaste los puntos que regalaste, en la cancha vacía. Eran once, y ninguno fue culpa de las piernas.', 'Practicaste respirar. Suena fácil, hasta que toca hacerlo cuando vas abajo.') },
      { t: 'No cambiemos nada, ya va a caer', da: { animo: 7, conf: { entrenador: -7, hinchas: 4 } }, dice: duelo('Guarda la libreta sin decir nada. Tú sales convencido.', 'Dice que bueno, con cara de que no. Tú ya vas silbando.', 'Te pide que lo dejes por escrito. Lo firmaste en una servilleta.') },
    ],
  },
  {
    id: 'rv-perdi-paliza', de: 'rival', cuando: 'despues', peso: 20, cada: 40, si: (m) => recien(m, false) && m.hizo('rv-roce') && m.ultimo!.paliza,
    texto: duelo(
      'Ese no eras tú, y no lo voy a andar contando. ¿Todo bien?',
      'Hoy no te encontré en la cancha, y a ti te conozco. No se lo voy a contar a nadie. ¿Estás bien?',
      'Fue raro ganarte así. No me gustó, y eso que me gusta ganarte. De mi boca no sale. ¿Comiste algo malo?',
      'Terminamos tan rápido que mi taxi todavía no llegaba. Ese partido no cuenta, y yo no lo cuento. ¿Estás bien?',
    ),
    salidas: [
      { t: 'Mal día. Gracias por preguntar', da: { conf: { rival: 10 }, animo: 4, estado: ['dudas', 1] }, dice: duelo('Te hace bien escribirlo. Después te quedas pensando si se nota tanto.', 'Contestó que a todos les toca uno. El tuyo todavía te da vueltas en la noche.', 'Te recomendó una sopa. La pediste y servía, pero el partido te siguió hasta la cama.', 'Conversaron hasta que llegó el taxi. Volviste más liviano, con una pregunta en el bolsillo.') },
      { t: 'Cuéntalo, así me enojo', da: { conf: { rival: -5, hinchas: 5 }, xp: 5 }, dice: duelo('Y lo contó. Esa semana entrenaste con el marcador pegado en el bolso.', 'Lo contó con lujo de detalles. Te levantaste a las seis tres días seguidos.', 'Lo contó con dibujos. El marcador te acompañó toda la semana, pegado en el espejo.', 'Lo contó esa misma noche. Al otro día llegaste a entrenar antes que el que abre.') },
    ],
  },
  // Entre un partido y otro
  {
    id: 'rv-practica', de: 'rival', cuando: 'llegada', peso: 5, cada: 40, si: (m) => aqui(m) && m.hizo('rv-roce') && m.conf('rival') > 25,
    texto: gira(
      'Tengo cancha a las diez y a nadie con quien pegar. ¿Media hora? Prometo no contar los puntos.',
      'El que iba a pelotear conmigo se quedó dormido. Yo pongo la cancha y las pelotas. ¿Media hora?',
      'Somos los dos únicos despiertos en este hotel. ¿Pegamos media hora, antes de que llegue la gente?',
    ),
    salidas: [
      { t: 'Voy, y con todo', da: { xp: 6, energia: -7, conf: { rival: 7 } }, dice: gira(
        'Media hora se transforma en dos. Los dos contaron los puntos.',
        'La media hora duró dos. Terminaron discutiendo una pelota que nadie estaba contando.',
        'Media hora, después otra, después un tie-break. Se despiden sin decir quién lo ganó.',
      ) },
      { t: 'Voy, pero escondo algo', da: (m) => ({ energia: -4, conf: { rival: -4 }, estado: [AFINA[m.fuerte] ?? 'saque', 3] }), dice: (m) => `No le muestras ni una vez tu ${m.fuerte}. Se da cuenta al final y se ríe apretado.` },
      { t: 'No doy pistas en el torneo', da: { conf: { rival: -6, entrenador: 6 } }, dice: (m) => `Termina pegándole a la muralla. ${profe(m)} te compra un jugo sin que lo pidas.` },
    ],
  },
  {
    id: 'rv-consejo', de: 'rival', cuando: 'semana', peso: 6, cada: 60, si: (m) => sano(m) && m.hizo('rv-roce') && m.racha < -2,
    texto: gira((m) => `Supe que llevas ${-m.racha} derrotas seguidas. Yo pasé por eso y no me escribió nadie. Por eso te escribo.`, (m) => `Van ${-m.racha} perdidos, ¿no? Los cuento, igual que tú cuentas los míos. A mí me pasó una vez. ¿Hablamos?`),
    salidas: [
      { t: '¿Y cómo saliste?', da: { conf: { rival: 12 }, animo: 8, estado: ['presion', 1] }, dice: gira('"Jugando torneos chicos, con dos hinchas y un perro", contesta. Ahora quieres devolverle el favor.', '"Dejé de contar", contesta. El próximo tuyo lo va a ver entero, y te avisa para que sepas.') },
      { t: 'Estoy bien, no pasa nada', da: { conf: { rival: -6 }, xp: 4 }, dice: gira('No le contestaste la verdad. Te fuiste a la cancha a buscarla.', 'Te manda un pulgar para arriba. Los dos saben que era mentira, y te fuiste a entrenar.') },
    ],
  },
  {
    id: 'rv-tecnico', de: 'rival', cuando: 'semana', peso: 3, cada: 90, si: (m) => !!m.rival && m.hizo('rv-roce') && !!m.equipo.entrenador,
    texto: gira(
      (m) => `Pregunta incómoda: ¿cómo es trabajar con ${profe(m)}? Es para un amigo que busca a alguien nuevo. De verdad es para un amigo.`,
      (m) => `Las risas de tu entrenamiento se escuchan hasta mi cancha. ¿Cómo es trabajar con ${profe(m)}? Pregunto por curiosidad.`,
    ),
    salidas: [
      { t: 'Buenísimo. Pregúntale', da: { conf: { rival: 9, entrenador: -8 } }, dice: (m) => `${profe(m)} se entera de que andas repartiendo su teléfono. Le dijo que no, pero te quedó mirando.` },
      { t: 'Sin horas hasta que me retire', da: { conf: { rival: -6, entrenador: 9 } }, dice: (m) => `Le mostraste la respuesta a ${profe(m)}. La tiene de fondo de pantalla.` },
    ],
  },
  {
    id: 'rv-dobles', de: 'rival', cuando: 'llegada', peso: 4, cada: 60, si: (m) => aqui(m) && m.hizo('rv-roce') && m.energia > 45 && m.conf('rival') > 35,
    texto: gira(
      'Se bajó mi pareja de dobles y cierran la lista en diez minutos. ¿Tú y yo? Así nos miramos feo de más cerca.',
      'Me quedé sin pareja de dobles y me piden un nombre al tiro. Iba a decir el tuyo. ¿Lo digo?',
    ),
    salidas: [
      { t: 'Anótame, yo cubro la red', da: { plata: 0.4, energia: -9, estado: ['volea', 4], conf: { rival: 9 } }, dice: 'Ganan uno, pierden el otro y discuten por tres pelotas del medio. Buen día.' },
      { t: 'Contigo, solo con red al medio', da: { conf: { rival: -5, entrenador: 5 }, energia: 3 }, dice: gira('Encuentra a otro en cinco minutos. Tú te vas a dormir siesta.', 'Jugó con el entrenador de otro, y se rieron toda la tarde. Tú dormiste.') },
    ],
  },
  {
    id: 'rv-exhibicion', de: 'rival', cuando: 'semana', peso: 4, cada: 80, si: (m) => sano(m) && m.hizo('rv-apuesta') && juntos(m) > 1 && m.energia > 40,
    texto: gira(
      'Un club quiere vernos jugar un lunes. Pagan a los dos por igual y hay asado. ¿Le hacemos?',
      'Un pueblo terminó su primera cancha y quiere que la estrenemos tú y yo. Pagan a los dos por igual y cocinan los vecinos. ¿Le hacemos?',
      'Van a armar una cancha en un estacionamiento y quieren que juguemos ahí. Pagan a los dos por igual y hay helado. ¿Le hacemos?',
    ),
    salidas: [
      { t: 'Le hacemos, y en serio', da: { plata: 1, energia: -10, conf: { rival: -4, hinchas: 7 } }, dice: 'A nadie le avisaron que era en serio. Terminan pidiendo revisión de una pelota.' },
      { t: 'Vamos, y nos reímos', da: { plata: 1, energia: -7, conf: { rival: 8, entrenador: -5 } }, dice: (m) => `Juegan un set con la mano cambiada. ${profe(m)} prefiere no mirar.` },
      { t: 'Esa semana cuido el cuerpo', da: { energia: 7, conf: { rival: -4 } }, dice: 'Te quedaste en cama hasta las once. Te llega una foto del plato, por si te daba hambre.' },
    ],
  },
  {
    id: 'rv-leyo', de: 'rival', cuando: 'semana', citada: true, cada: 20, si: (m) => !!m.rival,
    texto: (m) => `Leí lo que dijiste en ${m.dato.torneo ?? 'la prensa'}: "${m.dato.dicho ?? 'a él lo espero'}". ¿Eso era cariño o era guerra?`,
    salidas: [
      { t: 'Guerra, pero de la linda', da: { conf: { rival: -6, hinchas: 6 }, estado: ['confianza', 1] }, dice: 'Te manda un calendario con un círculo rojo. No dice qué día es.' },
      { t: 'Cariño, no le cuentes a nadie', da: { conf: { rival: 9, hinchas: -4 } }, dice: 'Lo contó en la siguiente entrevista, obvio.' },
      { t: 'Me cortaron la mitad', da: { conf: { rival: 5, agente: -5 }, animo: 3 }, dice: '"A mí también me pasa", contesta. Tu representante pasa el día pidiendo la grabación completa.' },
    ],
  },
  {
    id: 'rv-ano', de: 'rival', cuando: 'pretemporada', peso: 4, cada: 45, si: (m) => sano(m) && m.hizo('rv-roce'),
    texto: gira(
      (m) => `Buen año nuevo. Cerramos ${van(m)}. Te propongo algo: diez días de pretemporada juntos, a ver quién pide agua primero.`,
      (m) => `Vamos ${van(m)} y el año recién parte. Tengo cancha, cerro y diez días libres. ¿Entrenamos juntos? Pierde el que pida agua primero.`,
    ),
    salidas: [
      { t: 'Yo llevo el agua', da: { xp: 7, energia: -8, conf: { rival: 9 }, estado: ['fondo', 4] }, dice: 'Nadie pidió agua. Los dos terminaron en el suelo mirando el techo del gimnasio.' },
      { t: 'Este año entreno escondido', da: (m) => ({ conf: { rival: -7, entrenador: 5 }, estado: [AFINA[m.flojo] ?? 'resto', 5] }), dice: (m) => `Trabajas tu ${m.flojo} a puertas cerradas. Te escribe tres veces para saber en qué andas.` },
    ],
  },
  // El cierre
  {
    id: 'rv-cierre-amigo', de: 'rival', cuando: 'semana', peso: 18, cada: 60, si: (m) => !m.lesion && !m.hizo('rv-cierre') && maduro(m) && m.conf('rival') >= 62,
    texto: gira(
      (m) => `Saqué la cuenta: ${juntos(m)} partidos, ${van(m)}. Contigo aprendí cosas que no salen en ningún entrenamiento. Te lo digo una vez y nunca más.`,
      (m) => `Hoy ordené mis libretas. En una hay ${juntos(m)} partidos contigo, ${van(m)}, y es la más usada. Te lo tengo que agradecer, y lo voy a hacer una sola vez.`,
    ),
    salidas: [
      { t: 'Yo también. Una vez y nunca más', da: { sube: { mente: 2 }, conf: { rival: 12 }, animo: 8, marca: 'rv-cierre' }, dice: gira('Desde hoy tienes a alguien que sabe exactamente lo que se siente. Eso pesa en los puntos grandes.', 'Quedó dicho, y no se habló más. En los partidos difíciles ahora hay alguien más en tu tribuna.') },
      { t: 'Muéstrame ese saque tuyo', da: { sube: { saque: 1, resto: 1 }, energia: -8, conf: { rival: 8 }, marca: 'rv-cierre' }, dice: gira('Una tarde entera. Él te muestra el saque y tú le muestras cómo se lo leías.', 'Una clase por otra: saque a cambio de resto. Se conocen tanto que ninguno ganó dos puntos seguidos.') },
    ],
  },
  {
    id: 'rv-cierre-respeto', de: 'rival', cuando: 'semana', peso: 18, cada: 60, si: (m) => !m.lesion && !m.hizo('rv-cierre') && maduro(m) && m.conf('rival') > 34 && m.conf('rival') < 62,
    texto: gira(
      (m) => `Me preguntaron por el rival más difícil que he tenido y dije tu nombre. Vamos ${van(m)}, pero no fue por eso. Quería que lo supieras por mí.`,
      (m) => `Un niño quiso saber con quién me cuesta más jugar. Dije tu nombre sin pensarlo. Vamos ${van(m)}. Mejor que lo sepas por mí que por él.`,
      (m) => `Los que están empezando me preguntaron a quién tienen que mirar. Dije tu nombre${m.contraRival[0] ? ', y eso que me has ganado' : ''}. Vamos ${van(m)}, por si preguntan.`,
    ),
    salidas: [
      { t: 'Yo habría dicho el tuyo', da: { sube: { mente: 1 }, conf: { rival: 12, hinchas: 5 }, marca: 'rv-cierre' }, dice: gira('No van a ser amigos. Pero cuando se saludan en el pasillo, la gente se corre.', 'Contestó "gracias", y nada más. Desde entonces, en el comedor se guardan el asiento.', 'Se quedó pensando. Después preguntó cuál era tu partido favorito, y era el mismo.') },
      { t: 'Espera, que esto no termina', da: { sube: { fondo: 1 }, conf: { rival: -8 }, estado: ['confianza', 4], marca: 'rv-cierre' }, dice: gira('"Eso esperaba que dijeras". Vuelves a entrenar como si te hubiera ganado ayer.', '"Menos mal", contestó. Al otro día los dos pidieron cancha a las siete.', '"Entonces les digo que sigan mirando", contestó. Te fuiste a correr sin que te mandaran.') },
    ],
  },
  {
    id: 'rv-cierre-guerra', de: 'organizador', cuando: 'semana', peso: 18, cada: 60, si: (m) => !m.lesion && !m.hizo('rv-cierre') && maduro(m) && m.conf('rival') <= 34,
    texto: gira(
      (m) => `La gente llena la cancha cuando juegas con ${m.rival}. Queremos vender el duelo: afiche, los dos de brazos cruzados. Él ya dijo que sí.`,
      (m) => `Cuando juegas con ${m.rival} se me acaban las entradas y los estacionamientos. Quiero un afiche de los dos, de brazos cruzados y sin sonreír. Él ya practicó.`,
    ),
    salidas: [
      { t: 'De brazos cruzados me sale fácil', da: { plata: 2, conf: { rival: -6, hinchas: 10 }, estado: ['presion', 3], marca: 'rv-cierre' }, dice: gira('El afiche queda bueno de verdad. Está en todas las esquinas, y tú también.', 'No hubo que pedirles que no sonrieran. El afiche salió en todos los buses de la ciudad.') },
      { t: 'Prefiero ganarle y punto', da: { sube: { mente: 1 }, conf: { hinchas: -5, entrenador: 7 }, marca: 'rv-cierre' }, dice: gira('Sin afiche y sin foto. Lo único que queda es el marcador entre los dos.', 'El afiche quedó en blanco. La gente vino igual, y tú entraste a ganarle.') },
      { t: 'Llámenlo. Esto ya cansó', da: { conf: { rival: 15, hinchas: -6 }, animo: 6, marca: 'rv-cierre' }, dice: gira('Conversan veinte minutos en un estacionamiento. No se abrazan, pero se acaba la mala cara.', 'Se juntaron en la cafetería del club. Quedó media torta, y ninguna mala cara.') },
    ],
  },
];
/** La historia ya dio lo que tenia: hubo partido grande hace unas semanas, o llevan mas de un ano de roces y apuestas. */
function maduro(m: Mundo) { return !!m.rival && juntos(m) > 2 && ((m.hizo('rv-grande') && m.hace('rv-grande') > 2) || (m.hizo('rv-apuesta') && m.hace('rv-roce') > 58)); }

/** Las etapas de la historia, para mostrarlas junto al marcador entre los dos. */
export const ETAPAS = ['Recién se conocen', 'Se tienen ganas', 'Hay una apuesta', 'El partido grande', 'Una historia entera'];
export const etapaRival = (v: Vida) => (v.marcas['rv-cierre'] !== undefined ? 4 : v.marcas['rv-grande'] !== undefined ? 3 : v.marcas['rv-apuesta'] !== undefined || v.marcas['rv-lejos'] !== undefined ? 2 : v.marcas['rv-roce'] !== undefined ? 1 : 0);
/** Las mismas palabras que muestra Tu gente. */
export const trato = (v: Vida) => ['Guerra', 'Tensión', 'Distancia', 'Respeto', 'Amistad'][Math.min(4, Math.floor(v.conf.rival / 20))];

const PISO = { cat: 'doscientos', sup: 'dura' } as const, parejo = (e: Temporada, id: string) => 1 - Math.abs(2 * chance(e, e.yo, id, PISO) - 1), entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sinVerse = (v: Vida) => v.va - Math.max(v.marcas['rv-cruce'] ?? -99, v.rival?.desde ?? 0);
/** Los plazos de la historia, en semanas. desde: antes no hay rival. apura: si nadie se lo gano, se elige al mejor candidato. sinCruce: sin verse, se enfria. trasCierre: lo que sigue ahi despues del cierre. descanso: pausa antes del siguiente. */
export const DURA = { desde: 3, apura: 9, sinCruce: 44, trasCierre: 20, descanso: 6 };

/** Elige, mantiene o cambia al rival. No guarda nada: devuelve lo que tiene que quedar en v.rival. */
export function buscarRival(e: Temporada): Rival | undefined {
  const c = e.c, v = c?.vida; if (!c || !v) return undefined; const r = v.rival, u = v.ultimo;
  if (r) {
    const lejos = parejo(e, r.id) < 0.22 && sinVerse(v) > 16, listo = v.marcas['rv-cierre'] !== undefined && v.va - v.marcas['rv-cierre'] > DURA.trasCierre && sinVerse(v) > 8;
    return !e.fuera?.includes(r.id) && !lejos && !listo && sinVerse(v) <= DURA.sinCruce ? { ...r, etapa: etapaRival(v) } : undefined;
  }
  if (v.va < DURA.desde || (v.marcas['fin-rival'] !== undefined && v.va - v.marcas['fin-rival'] < DURA.descanso)) return undefined;
  const l = Object.entries(v.duelos).filter(([id]) => id !== v.amigo && !e.fuera?.includes(id) && v.marcas[`fue-${id}`] === undefined).map(([id, [g, p]]) => {
    const hoy = !!u && u.id === id && v.va - u.va < 2, cerca = parejo(e, id), edad = REAL[id] && REAL[id].edad + e.ano - 2027, generacion = edad ? 1 - Math.min(1, Math.abs(edad - c.edad) / 10) - (edad > 34 ? 1 : 0) : 0;
    const picante = hoy && (g + p > 1 || u!.falta < 2 || apretado(u!.marcador) || (!u!.gane && u!.sorpresa < -0.3)); return { id, hoy, picante, cerca, s: (p > 1 ? 3 : 0) + Math.min(3, g + p) + 3 * cerca + 0.8 * generacion + (hoy ? 2.5 : 0) + (picante ? 1.5 : 0), sirve: cerca > (p > 1 ? 0.15 : 0.35) };
  }).filter((x) => x.sirve).sort((a, b) => b.s - a.s), x = l.find((y) => y.picante) ?? (v.va >= DURA.apura ? l[0] : undefined);
  return x && { id: x.id, desde: v.va, cruces: 0, etapa: 0 };
}
/** Tres sets, o el ultimo por un solo juego. */
const apretado = (s: string) => { const l = s.split(', '), [a, b] = l.at(-1)!.split('-').map(Number); return l.length > 2 || a - b === 1; };

/** Deja al dia la historia con el rival. Se llama despues de cada partido y al abrir cada semana. Devuelve true si cambio de persona. */
export function ponerRival(e: Temporada): boolean {
  const c = e.c, v = c?.vida; if (!c || !v) return false; const M = v.marcas, H = v.hechos, antes = v.rival, visto = () => { const [g, p] = v.duelos[v.rival!.id] ?? [0, 0], [G, P] = [H['rv-g'] ?? g, H['rv-p'] ?? p]; H['rv-g'] = g; H['rv-p'] = p; return g + p > G + P ? (p > P ? -1 : 1) : 0; };
  if (antes) {
    const q = visto(); if (q) { v.cuantas = 0; M['rv-cruce'] = v.va; M[q > 0 ? 'rv-gane' : 'rv-perdi'] = v.va; delete M[q > 0 ? 'rv-perdi' : 'rv-gane']; if (q < 0) for (const p of [...v.promesas]) if (p.a === 'rival' && p.reto.tipo === 'vencer') pierde(c, p); if (v.plan) { if (q > 0) delete M[`rv-plan-${v.plan}`]; else M[`rv-plan-${v.plan}`] = v.va; } }
    if (M['rv-lejos'] !== undefined && (M['rv-lejos'] !== v.va || e.listo)) { if (M['rv-lejos'] === v.va) cobrarLejos(e); delete M['rv-lejos']; M['rv-apuesta'] = v.va; }
  }
  const r = buscarRival(e);
  if (antes && r?.id !== antes.id) {
    for (const k of Object.keys(M)) if (/^(promesa-)?rv-/.test(k)) delete M[k]; for (const k of ['rv-g', 'rv-p', 'rv-turno', 'rv-suma']) delete H[k]; v.citas = v.citas.filter((x) => !x.carta.startsWith('rv-')); v.promesas = v.promesas.filter((p) => p.a !== 'rival'); delete v.recuerdos.rival; if (v.carta?.id.startsWith('rv-')) v.carta = undefined;
    M['fin-rival'] = v.va; M[`fue-${antes.id}`] = v.va;
  }
  v.rival = r; if (!r) return !!antes; if (r.id === antes?.id) { corre(e); return false; }
  const [g, p] = v.duelos[r.id] ?? [0, 0], u = v.ultimo; v.conf.rival = 46 - 2 * Math.min(4, g + p); visto(); if (u && u.id === r.id && u.va === v.va) { M['rv-cruce'] = v.va; M[u.gane ? 'rv-gane' : 'rv-perdi'] = v.va; v.cuantas = 0; } corre(e); return true;
}
function pierde(c: Carrera, p: Compromiso) { const v = c.vida!, cambios = contar(c, p.mal); v.promesas = v.promesas.filter((q) => q !== p); aplicar(c, p.mal, true); v.avisos.push({ de: p.a, t: p.diceMal, bien: false, cambios }); if (v.avisos.length > 3) v.avisos.shift(); v.marcas[`promesa-${p.id}-no`] = v.va; v.hechos.fallidas = (v.hechos.fallidas ?? 0) + 1; }
/** Las apuestas de quien llega primero son carreras de verdad: si el llega antes a los seis partidos, a la semifinal o al puesto, se pierden ahi mismo. */
function corre(e: Temporada) {
  const c = e.c!, v = c.vida!, M = v.marcas, H = v.hechos, id = v.rival!.id, el = ranking(e).find((x) => x.id === id)?.puesto ?? 999; if (el > proximo(v.puesto)) M['rv-atras'] = v.va; else delete M['rv-atras'];
  if (!v.promesas.some((p) => p.id === 'rv-gana')) delete H['rv-suma']; else if (e.listo && M['rv-conto'] !== v.va) { M['rv-conto'] = v.va; H['rv-suma'] = (H['rv-suma'] ?? 0) + ganoEl(e, id); }
  for (const p of [...v.promesas]) if (p.a === 'rival' && ((p.reto.tipo === 'puesto' && el <= p.reto.n && v.puesto > p.reto.n) || (p.reto.tipo === 'ganar' && (H['rv-suma'] ?? 0) >= p.reto.n) || (p.id === 'rv-semi' && enSemi(e, id)))) pierde(c, p);
}
/** Partidos que gano otro jugador esta semana. En tu cuadro se cuentan; en los demas se deducen de sus puntos, y si hay duda (paso libre, Challenger) se cuenta de menos. */
export function ganoEl(e: Temporada, id: string): number {
  const l = e.cuadro?.flat() ?? [], ch = e.ahora[`ch${e.n}`]?.[id] ?? 0; if (l.some((p) => p.a === id || p.b === id)) return l.filter((p) => p.g === id && p.b).length;
  if (ch) return [4, 11, 19, 38, 75].filter((x) => ch >= x).length; const x = semana(e).find((y) => e.ahora[y.id]?.[id] !== undefined); if (!x) return 0;
  const t = tablaDe(x), libre = Number.isInteger(Math.log2(x.tam)) ? 0 : 1; return Math.max(0, t.length - 1 - t.findIndex((y) => e.ahora[x.id][id] >= y) - libre);
}
/** Si el llego a una semifinal esta semana, en tu cuadro o en otro. De los Challenger que no juegas solo se sabe cuantos puntos saco: desde 19 es seguro que si. */
const enSemi = (e: Temporada, id: string) => !!e.listo && (!!e.cuadro?.at(-2)?.some((p) => p.a === id || p.b === id) || (e.ahora[`ch${e.n}`]?.[id] ?? 0) >= 19 || semana(e).some((x) => (e.ahora[x.id]?.[id] ?? 0) >= tablaDe(x)[2]));
/** La apuesta de quien llega mas lejos: se paga apenas termina el torneo, mirando el cuadro de verdad. */
function cobrarLejos(e: Temporada) {
  const c = e.c!, v = c.vida!, hasta = (id: string) => e.cuadro!.reduce((n, l) => n + (l.some((p) => p.g === id) ? 1 : 0), 0), yo = hasta(e.yo), el = hasta(v.rival!.id), bien = yo > el;
  const x: Efecto = yo === el ? { conf: { rival: 5 }, animo: 3 } : bien ? { conf: { rival: 4, hinchas: 4 }, animo: 6 } : { conf: { rival: 5 }, energia: -4, animo: -3 }, cambios = contar(c, x); aplicar(c, x, true);
  v.avisos.push({ de: 'rival', t: LEJOS[turno(v.va)][yo === el ? 'empate' : bien ? 'gana' : 'pierde'], bien: yo >= el, cambios });
}
/** Mira si tu rival esta en este cuadro y donde se verian. Si te toca el, alguien puede hablar una vez mas esa semana, y entras como corresponde: con confianza si le ganaste la ultima, con presion si es guerra, con la cabeza fria si son amigos. */
export function verRival(e: Temporada): boolean {
  const v = e.c?.vida, id = v?.rival?.id, r = e.cuadro?.at(-1); if (!v || !id || !r || e.listo) return false; const M = v.marcas, en = (x: string) => r.findIndex((p) => (p.a === x || p.b === x) && (!p.g || p.g === x)); for (let k = 0; k < 8; k++) delete M[`rv-en-${k}`];
  let a = en(e.yo), b = en(id), k = Math.log2(r.length); if (b < 0) { delete M['rv-aqui']; return false; } M['rv-aqui'] = v.va; if (rival(e) === id) { const k = v.va * 100 + e.cuadro!.length; if (v.hechos['rv-turno'] !== k) { v.hechos['rv-turno'] = k; v.cuantas = 0; const n = v.conf.rival; if (M['rv-gane'] !== undefined) ponerEstado(v, 'confianza', 1); if (n < 20) ponerEstado(v, 'presion', 1); else if (n >= 80) ponerEstado(v, 'mente', 1); } return true; } if (a < 0 || e.grupos) return false; while (a !== b) { a >>= 1; b >>= 1; k--; } M[`rv-en-${Math.max(0, Math.round(k))}`] = v.va; return false;
}

type Estilo = Ficha['estilo'];
/** Lo que tiene de distinto este partido: el lazo y la pista para la ficha, cuanta gente mas va, como sale a jugar el y los planes con los que ya perdiste. */
export interface Clima { lazo: string; pista?: { t: string; bien: boolean }; /** Se suma a lo lleno del estadio. */ gente: number; /** Merece presentacion. */ grande: boolean; suyo: Partial<Estilo>; quemados: string[] }
/** Cambia como juega, no que tan bien: medido en mas de cien partidos por caso, mueve cerca de un punto de cada cien. */
const CAMBIA: [suyo: Partial<Estilo>, t: string][] = [[{ red: 0.45 }, 'Perdió la última. Hoy va a subir más a la red'], [{ cortado: 0.3, seguridad: 0.02 }, 'Perdió la última. Hoy te va a cortar la pelota'], [{ potencia: 0.08 }, 'Perdió la última. Hoy viene a pegar primero']];
export function climaRival(e: Temporada): Clima | undefined {
  const v = e.c?.vida, r = v?.rival; if (!v || !r || rival(e) !== r.id) return undefined; const M = v.marcas, n = v.conf.rival, [g, p] = v.duelos[r.id] ?? [0, 0], et = etapaRival(v), suyo: Partial<Estilo> = {}, pon = (x: Partial<Estilo>) => { for (const k of Object.keys(x) as (keyof Estilo)[]) suyo[k] = (suyo[k] ?? 0) + x[k]!; };
  let pista: Clima['pista']; if (n < 20) { pon({ potencia: 0.07, seguridad: -0.02 }); pista = { t: 'Entre ustedes hay guerra: pega más fuerte y falla más', bien: true }; } else if (n >= 80) { pon({ seguridad: 0.03 }); pista = { t: 'Se conocen de memoria: hoy va a regalar poco', bien: false }; }
  if (M['rv-gane'] !== undefined) { const [x, t] = CAMBIA[(Math.floor(suerteDe(`${r.id}|cambia`) * 3) + g + p) % 3]; pon(x); if (suyo.potencia) suyo.potencia = Math.min(0.1, suyo.potencia); pista = { t, bien: false }; } else if (M['rv-perdi'] !== undefined) pista ??= { t: 'Te ganó la última y viene a hacer lo mismo', bien: false };
  return { lazo: et === 3 && v.va - M['rv-grande'] < 1 ? 'El partido grande' : g + p > 1 ? `Tu rival, capítulo ${g + p + 1}` : 'Tu rival', pista, gente: 0.08 + 0.02 * Math.min(4, g + p) + (n < 20 ? 0.06 : 0), grande: g + p > 2 || et > 2, suyo, quemados: Object.keys(M).filter((k) => k.startsWith('rv-plan-') && v.va - M[k] < 40).map((k) => k.slice(8)) };
}
/** Lo que va en "Lo que tienes abierto": cuanto van entre los dos y lo mas fresco de la historia. La cara la pone la pantalla con id. */
export function rivalAbierto(e: Temporada) {
  const v = e.c?.vida, r = v?.rival; if (!v || !r) return undefined; const M = v.marcas, [yo, el] = v.duelos[r.id] ?? [0, 0], k = [0, 1, 2, 3].find((i) => M[`rv-en-${i}`] === v.va), van = (x: string) => v.promesas.find((p) => p.id === x), hace = (x: string) => v.va - (M[x] ?? -99), q = ranking(e).find((x) => x.id === r.id)?.puesto;
  const dice = rival(e) === r.id ? 'Te toca ahora' : e.cuadro && !e.listo && k !== undefined ? `Se verían en ${['la final', 'semifinal', 'cuartos', 'octavos'][k]}` : van('rv-gana') ? `Apuesta: tú ${van('rv-gana')!.lleva}, él ${v.hechos['rv-suma'] ?? 0}` : van('rv-puesto') && q && q < 2000 ? `Apuesta: él va ${mil(q)}` : van('rv-semi') ? 'Apuesta: semifinal' : van('rv-cruce') ? 'Apuesta en el próximo' : hace('rv-perdi') < 9 ? 'Te ganó la última' : hace('rv-gane') < 9 ? 'Le ganaste la última' : q && q < 2000 ? `Tu rival, va ${mil(q)}` : 'Tu rival'; return { id: r.id, nombre: nombrePersona(v, 'rival'), yo, el, dice };
}
/** La ficha del rival con el clima de hoy. Es una copia: la original no se toca. */
export const fichaDuelo = (f: Ficha, k?: Pick<Clima, 'suyo'>): Ficha => { if (!k) return f; const o = { ...f.estilo }; for (const x of Object.keys(k.suyo) as (keyof Estilo)[]) o[x] = entre(o[x] + k.suyo[x]!, 0.1, 1); return { ...f, estilo: o }; };
/** Los planes de proponer(), con el que ya fallo contra el al final y dicho. Asi tu entrenador aprende de la derrota. */
export const sinQuemar = <P extends { plan: { id: string }; dice: string; entrenador: boolean }>(l: P[], k?: Pick<Clima, 'quemados'>): P[] => { const mal = (x: P) => !!k?.quemados.includes(x.plan.id); return [...l].sort((a, b) => +mal(a) - +mal(b)).map((x, i) => ({ ...x, entrenador: !i, dice: mal(x) ? 'Con esto perdimos la última vez con él. Si lo repites, que sea por algo.' : x.dice })); };

/** Lo que se gana o se paga con la semana ya cerrada (una meta, una apuesta, una respuesta despues del ultimo partido) entra en ese mismo parte, y no una semana tarde. */
function alParte(c: Carrera) { const p = c.parte, k = c.vida!.caja, mete = (a: Cuentas, de: Cuentas) => { for (const x in de) a[x] = (a[x] ?? 0) + de[x]; }; if (!p) return; mete(p.entra, k.entra); mete(p.sale, k.sale); mete(c.entra, k.entra); mete(c.sale, k.sale); p.xp += k.xp; c.vida!.caja = { entra: {}, sale: {}, xp: 0 }; }
/** Pone al dia todo lo que no se ve: los hitos, el rival, la meta del ano y el parte. Se llama al abrir la semana, al hacerse el cuadro, antes y despues de cada partido y antes de mostrar el parte. Se puede llamar de mas: repetirla no cambia nada. */
export function alDia(e: Temporada) { if (!e.c?.vida) return; hitos(e); ponerRival(e); verRival(e); metaAlDia(e); alParte(e.c); }
