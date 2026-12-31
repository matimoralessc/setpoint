import { suerteDe } from '../nivel';
import type { Temporada } from '../tour';
import type { Carta, Mundo, Promesa, Ultimo } from './tipos';
import { unidad } from './vida';

const de = (m: Mundo) => m.ultimo!, GRANDES = ['slam', 'mil', 'finales'], CHICOS = ['challenger', 'futuro'], grande = (m: Mundo) => GRANDES.includes(de(m).cat), chico = (m: Mundo) => CHICOS.includes(de(m).cat);
const conRival = (m: Mundo) => !!m.rival && de(m).apellido === m.rival, copa = (m: Mundo) => de(m).gane && de(m).falta === 0, hito = (m: Mundo, k: string) => m.hace(`hito-${k}`) < 2;
/** Cosas con precio propio: unas flores cuestan lo mismo para el 1 que para el 500. n es lo que pesa la decision en unidades y tope lo que vale en dolares; se mueve lo menor. q es quien paga, o el puesto que va a tener cuando pague. */
export const vale = (q: Mundo | number, n: number, tope: number) => Math.min(n, tope / unidad(typeof q === 'number' ? q : q.puesto));
/** Los miles con punto, como en el resto del juego. */
export const mil = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** El torneo dicho en una frase: "Roma", "el Challenger de Temuco", "las Finales". */
export const elTorneo = (x: { torneo: string; cat: string }) => (x.cat === 'finales' ? 'las Finales' : /^(Challenger|Futuro) |Open$/.test(x.torneo) ? `el ${x.torneo}` : x.torneo);
export const delTorneo = (x: { torneo: string; cat: string }) => { const t = elTorneo(x); return t.startsWith('el ') ? `del ${t.slice(3)}` : `de ${t}`; };
/** El ultimo set se fue por un solo juego. */
export const porNada = (u: Pick<Ultimo, 'marcador'>) => { const [a, b] = u.marcador.split(', ').at(-1)!.split('-').map(Number); return a - b === 1; };
/** Cuantos juegos tuvo el partido. Un partido corto son 6 y uno largo 20: con eso se mide si una cuenta es mucho o poco. */
export const juegos = (u: Pick<Ultimo, 'marcador'>) => (u.marcador.match(/\d+/g) ?? []).reduce((s, x) => s + +x, 0);
/** Una paliza de verdad: en un set corto, solo sin regalar ni un juego. */
export const barrida = (u: Pick<Ultimo, 'marcador' | 'paliza'>) => u.paliza && (u.marcador.includes(',') || +u.marcador.split('-')[1] <= (+u.marcador.split('-')[0] > 4 ? 1 : 0));
/** Lo que llama la atencion segun el largo del partido. Medido con partidos de la computadora: es lo que pasa en uno de cada diez. */
export const mucho = { dobles: (u: Ultimo) => u.jugado && u.dobles >= Math.max(3, juegos(u) * 0.28), aces: (u: Ultimo) => u.jugado && u.aces >= Math.max(3, juegos(u) * 0.24), winners: (u: Ultimo) => u.jugado && u.winners >= Math.max(10, juegos(u) * 1.5), errores: (u: Ultimo) => u.jugado && u.errores >= Math.max(18, juegos(u) * 2.9) && u.errores > 2 * u.winners, larga: (u: Ultimo) => u.jugado && u.larga >= 25 + Math.max(0, juegos(u) - 8), chances: (u: Ultimo) => u.jugado && u.chances >= Math.max(3, juegos(u) * 0.3) && u.quiebres <= juegos(u) / 14 };
const promesa = (id: string, a: Promesa['a'], texto: string, reto: Promesa['reto'], semanas: number, bien: Promesa['bien'], mal: Promesa['mal'], diceBien: string, diceMal: string): Promesa => ({ id: `pr-${id}`, a, texto, reto, semanas, bien, mal, diceBien, diceMal });
const VUELTA = [1200, 800, 500, 350, 250, 180, 130, 100, 75, 50, 30, 20, 10, 5, 3, 1], volver = (m: Mundo) => VUELTA.find((n) => n <= m.puesto * 0.7) ?? 1;

/** El periodista de los torneos grandes. Tiene que decir lo mismo que en caras.ts, porque por el nombre se busca su cara. */
const DE_AFUERA = 'Ian Hathersage';
/** Quien te entrena, por su nombre: puede ser hombre o mujer. */
export const profe = (m: Mundo) => m.equipo.entrenador ?? 'Don Lalo';
export type Frase = string | ((m: Mundo) => string);
/** Cual de las n redacciones toca. Cambia con el ano, y cada carrera parte en una distinta: la marca giro la pone hitos(e) una vez, con la suerte de la partida. Si son dos van A, B, B, A: asi lo que vuelve cada dos anos no cae siempre en la misma. */
export const version = (m: Mundo, n: number) => { const y = m.ano + (m.hizo('giro') ? Math.abs(m.hace('giro') - m.va) : 0); return n === 2 ? ((y >> 1) ^ y) & 1 : y % n; };
/** Lo que vuelve cada ano no se dice dos veces igual. Los botones tienen que servir para todas las redacciones. */
export const gira = (...l: Frase[]) => (m: Mundo) => { const f = l[version(m, l.length)]; return typeof f === 'string' ? f : f(m); };

/** Preguntas sobre algo que paso de verdad en el ultimo partido. Ninguna respuesta es la correcta. */
export const PRENSA: Carta[] = [
  // El saque
  {
    id: 'pr-dobles-perdi', de: 'prensa', cuando: 'despues', peso: 6, si: (m) => !de(m).gane && mucho.dobles(de(m)),
    texto: gira((m) => `${de(m).dobles} dobles faltas hoy. ¿Qué le pasó a ese saque?`, (m) => `Contamos ${de(m).dobles} dobles faltas. Las contamos dos veces. ¿Dónde quedó el saque?`),
    salidas: [
      { t: 'Ayer cambiamos el lanzamiento', da: { conf: { hinchas: 8, entrenador: -6 } }, dice: gira((m) => `La gente agradece la verdad. ${profe(m)} habría preferido que se quedara en el camarín.`, (m) => `Se escuchó un "ah" general. Al fondo, ${profe(m)} se tapó la cara con la gorra.`) },
      { t: 'Mañana saco dos canastos', da: { conf: { entrenador: 4 }, promete: promesa('canastos', 'entrenador', 'Una semana de entrenamiento para arreglar el saque', { tipo: 'entrenar', n: 1 }, 4, { estado: ['saque', 5], conf: { entrenador: 5 } }, { conf: { entrenador: -7, hinchas: -4 } }, 'Dos canastos y uno de yapa. El saque volvió.', 'Los dos canastos siguen llenos. En la sala de prensa se acuerdan.') }, dice: gira('Lo anotan con fecha. Alguien lo va a revisar.', 'Un periodista se ofreció a recoger las pelotas. Quedó anotado él también.') },
      { t: 'Le pegué bien, movieron la línea', da: { conf: { hinchas: 4, entrenador: -4 }, animo: 5 }, dice: gira('Carcajada general. El juez de línea, al fondo, es el único serio.', 'Se rieron todos. El juez de línea pidió derecho a réplica.') },
    ],
  },
  {
    id: 'pr-dobles-gane', de: 'prensa', cuando: 'despues', peso: 5, si: (m) => de(m).gane && mucho.dobles(de(m)),
    texto: gira((m) => `Regalaste ${de(m).dobles} dobles faltas y ganaste igual. ¿Cuál es el truco?`, (m) => `Hoy fueron ${de(m).dobles} dobles faltas, y el que celebra eres tú. ¿Cómo se hace eso?`),
    salidas: [
      { t: 'Devolver mejor de lo que saco', da: { estado: ['resto', 3], conf: { entrenador: -4 } }, dice: gira((m) => `Te lo crees y se te nota al devolver. ${profe(m)} te recuerda que el saque también existe.`, (m) => `En la sala lo anotaron como consejo. ${profe(m)} lo anotó como tarea, para mañana temprano.`) },
      { t: 'Que el otro se ponga nervioso', da: { conf: { hinchas: 6, amigo: -4 } }, dice: gira('Se ríen. En el camarín, en cambio, ahora creen que fallas a propósito.', 'Gustó tanto que esa noche, en el comedor, ya te decían "El Suspenso".') },
    ],
  },
  {
    id: 'pr-aces', de: 'prensa', cuando: 'despues', peso: 5, si: (m) => de(m).gane && mucho.aces(de(m)),
    texto: (m) => `${de(m).aces} aces. ¿De dónde salió ese saque?`,
    salidas: [
      { t: 'Del club donde partí, a las siete', da: { conf: { casa: 8, hinchas: -3 } }, dice: 'En el club pegan el recorte en el mesón. Los periodistas querían un secreto y se van con un horario.' },
      { t: 'De un entrenador insoportable', da: { conf: { entrenador: 8 }, energia: -6 }, dice: 'Lo toma como el elogio del año. De premio, media hora más de saque.' },
      { t: 'De las pocas ganas de correr', da: { conf: { hinchas: 6 }, fama: -0.02, animo: 3 }, dice: 'Fue la frase del día. A los que venden zapatillas no les gustó tanto.' },
    ],
  },
  // Como se dio el partido
  {
    id: 'pr-remontada', de: 'prensa', cuando: 'despues', peso: 6, si: (m) => de(m).gane && de(m).remontada,
    texto: gira(
      'Estabas afuera y lo diste vuelta. ¿Qué te dijiste en la silla?',
      'Media tribuna ya iba camino al estacionamiento. ¿Qué te decías cuando ibas perdiendo?',
      'Te tapaste la cabeza con la toalla y volviste siendo otro. ¿Qué te dijiste ahí debajo?',
    ),
    salidas: [
      { t: 'Que el hotel ya estaba pagado', da: { conf: { hinchas: 8, agente: -5 } }, dice: gira(
        'La frase termina impresa en poleras. Tu representante soñaba con algo más elegante.',
        'El hotel la puso en la recepción, con marco. Tu representante pide que la próxima la revisen juntos.',
      ) },
      { t: 'Nada. Me comí un plátano', da: { animo: 7, conf: { hinchas: -4 } }, dice: gira('Es la verdad y es fome. Dormiste como tronco.', 'Esperaban una frase para el bronce. Anotaron "plátano" y se fueron.') },
      { t: 'Que él también estaba cansado', da: { estado: ['fondo', 3], conf: { amigo: -5 } }, dice: 'Ahora en el camarín todos respiran por la nariz cuando los miras.' },
    ],
  },
  {
    id: 'pr-paliza-favor', de: 'prensa', cuando: 'despues', peso: 3, si: (m) => de(m).gane && barrida(de(m)),
    texto: gira(
      (m) => `${de(m).marcador}. ¿En algún momento te dio pena?`,
      (m) => `La gente todavía venía entrando y ya se estaban dando la mano. ${de(m).marcador}. ¿No te dio un poco de pena?`,
      (m) => `Hoy el público se fue con la entrada casi nueva. ¿Da pena ganar ${de(m).marcador}?`,
    ),
    salidas: [
      { t: 'Pena me dan las que fallé', da: { conf: { entrenador: 6, hinchas: -5 } }, dice: gira(
        (m) => `Sonó más duro de lo que querías. ${profe(m)} la subrayó con amarillo.`,
        (m) => `El titular se escribe solo y no te deja muy simpático. A ${profe(m)} le encantó.`,
      ) },
      { t: 'Sí. Yo he estado al otro lado', da: { conf: { amigo: 8 }, animo: -4 }, dice: gira(
        'Te lo agradecen en el camarín. Tú te quedas acordándote de esas tardes.',
        'En el comedor te guardaron un puesto. Comiste poco, acordándote de esas tardes.',
      ) },
    ],
  },
  {
    id: 'pr-paliza-contra', de: 'prensa', cuando: 'despues', peso: 5, si: (m) => !de(m).gane && barrida(de(m)),
    texto: gira(
      (m) => `${de(m).marcador} en contra. ¿Hubo partido?`,
      (m) => `Fue ${de(m).marcador} y se acabó. ¿En algún momento lo sentiste cerca?`,
      'Algunos todavía buscaban su asiento cuando terminó. ¿Alcanzaste a entrar en el partido?',
    ),
    salidas: [
      { t: 'El calentamiento estuvo parejo', da: { conf: { hinchas: 7, entrenador: -6 } }, dice: (m) => `Todos se ríen, hasta el del micrófono. ${m.equipo.entrenador ? `${profe(m)} cierra la libreta de un golpe.` : 'Don Lalo, en el club, apaga la radio de un golpe.'}` },
      { t: 'Pregúntenme el lunes', da: { energia: 6, conf: { hinchas: -6 } }, dice: gira('Sales por la puerta de atrás. El lunes no llamó nadie, y fue un alivio.', 'Se quedan con los micrófonos en el aire. Tú ya ibas en el ascensor.') },
      { t: 'No, y fue culpa mía', da: { animo: -5, conf: { entrenador: 7 } }, dice: (m) => `Cinco palabras y silencio. ${m.equipo.entrenador ? `${profe(m)} te espera afuera con el auto andando.` : 'Don Lalo te llama en la noche y habla de cualquier otra cosa.'}` },
    ],
  },
  {
    id: 'pr-chances', de: 'prensa', cuando: 'despues', peso: 6, si: (m) => !de(m).gane && mucho.chances(de(m)),
    texto: (m) => `Tuviste ${de(m).chances} puntos de quiebre y aprovechaste ${de(m).quiebres || 'ninguno'}. ¿Qué pasa en esos puntos?`,
    salidas: [
      { t: 'Me apuro. Todos lo saben', da: { conf: { hinchas: 6 }, estado: ['dudas', 1], xp: 3 }, dice: 'Ahora lo saben también los que faltaban. Pero sacártelo de encima te hizo bien.' },
      { t: 'Pasa que él saca bien', da: { animo: 5, conf: { entrenador: -6 } }, dice: (m) => `Es una respuesta cómoda. ${profe(m)} tiene el video y no opina lo mismo.` },
      { t: 'Gano dos seguidos y se olvida', da: { conf: { hinchas: 4 }, promete: promesa('quiebres', 'hinchas', 'Ganar 2 partidos seguidos', { tipo: 'seguidos', n: 2 }, 6, { conf: { hinchas: 7 }, animo: 6 }, { conf: { hinchas: -6 } }, 'Dos seguidos, y nadie volvió a nombrar los quiebres.', 'No fueron dos seguidos. La planilla con tus quiebres sigue abierta.') }, dice: 'Alguien ya abrió una planilla con tus quiebres. Le pusieron tu nombre.' },
    ],
  },
  {
    id: 'pr-errores', de: 'prensa', cuando: 'despues', peso: 4, si: (m) => !de(m).gane && mucho.errores(de(m)),
    texto: (m) => `${de(m).errores} errores tuyos. ¿Te ganaron o te ganaste?`,
    salidas: [
      { t: 'Prefiero fallar yo que esperar', da: { estado: ['derecha', 3], conf: { entrenador: -6 } }, dice: (m) => `Sales igual de atrevido. ${profe(m)} te pone un cono en la mitad de la cancha.` },
      { t: 'Empate entre los dos', da: { conf: { hinchas: 6 }, animo: -3 }, dice: 'Buena respuesta. En el auto ya no te dio tanta risa.' },
    ],
  },
  {
    id: 'pr-winners', de: 'prensa', cuando: 'despues', peso: 4, si: (m) => de(m).gane && mucho.winners(de(m)),
    texto: (m) => `${de(m).winners} tiros ganadores. ¿Hoy veías la pelota más grande?`,
    salidas: [
      { t: 'Del porte de una sandía', da: { conf: { hinchas: 7 }, estado: ['presion', 1] }, dice: 'Al partido siguiente llegó gente con sandías. No es chiste. Ahora hay que repetirlo.' },
      { t: 'La vi igual, le pegué antes', da: { conf: { entrenador: 7, hinchas: -4 } }, dice: (m) => `Respuesta de cancha chica, como le gustan a ${profe(m)}. Nadie más la entendió.` },
    ],
  },
  {
    id: 'pr-larga', de: 'prensa', cuando: 'despues', peso: 4, si: (m) => mucho.larga(de(m)),
    texto: (m) => `Hubo un punto de ${de(m).larga} golpes. ¿En qué piensa uno en el golpe veinte?`,
    salidas: [
      { t: 'En qué hay de almuerzo', da: { conf: { hinchas: 7 }, animo: 3, energia: -3 }, dice: 'El comedor te guarda un plato con tu nombre. Es enorme y te lo comes entero.' },
      { t: 'En que él también va en veinte', da: { estado: ['fondo', 3], conf: { hinchas: -4 } }, dice: 'Se produce un silencio. Al próximo rival le van a pesar las piernas antes de partir.' },
    ],
  },
  {
    id: 'pr-pornada', de: 'prensa', cuando: 'despues', peso: 4, si: (m) => !de(m).gane && porNada(de(m)) && de(m).falta < 4,
    texto: 'Se te fue por un juego. ¿Esa pelota la vas a ver esta noche?',
    salidas: [
      { t: 'Esta noche y la del martes', da: { conf: { hinchas: 6 }, animo: -4 }, dice: 'Te llegan mensajes de gente que tampoco duerme. Esa noche la viste dos veces.' },
      { t: 'Ya la vi. Ahora quiero comer', da: { animo: 5, conf: { entrenador: -4 } }, dice: (m) => `Pides doble. ${profe(m)} quería verla contigo, cuadro por cuadro.` },
      { t: 'La practico hasta que entre', da: { xp: 5, energia: -7 }, dice: 'Cumpliste ese mismo día, con los zapatos todavía húmedos. Entró en la número treinta.' },
    ],
  },
  // Sorpresas
  {
    id: 'pr-batacazo', de: 'prensa', cuando: 'despues', peso: 8, si: (m) => de(m).gane && de(m).sorpresa > 0.45 && de(m).falta > 0,
    texto: gira(
      (m) => `Nadie daba un peso por ti contra ${de(m).apellido}. ¿Tú sí?`,
      (m) => `Antes de tu partido con ${de(m).apellido} le preguntamos a treinta personas quién ganaba. Ninguna dijo tu nombre. ¿Tú lo habrías dicho?`,
      (m) => `El bus de vuelta te esperaba con el motor andando. Nadie creía que le ganabas a ${de(m).apellido}. ¿Tú sí?`,
    ),
    salidas: [
      { t: 'Yo tampoco, pero no preguntaron', da: { conf: { hinchas: 9, entrenador: -5 } }, dice: gira((m) => `La frase del torneo. ${profe(m)} jura que sí te lo había dicho.`, (m) => `Se rio toda la sala. ${profe(m)} anotó la frase para usarla en tu contra.`, (m) => `El chofer apagó el motor y pidió una foto. ${profe(m)} insiste en que había un plan.`) },
      { t: 'Cambié el pasaje antes de jugar', da: (m) => ({ plata: -vale(m, 0.3, 350), estado: ['confianza', 3] }), dice: gira('No era cierto, y ahora hay que cambiarlo de verdad. Pero de tanto decirlo, te lo creíste.', 'Mentira, pero quedó buena. Esa noche cambiaste el pasaje de verdad, y te gustó pagarlo.', 'Te cobraron el cambio ahí mismo. Dijiste que volvías después de la final, y te lo empezaste a creer.') },
    ],
  },
  {
    id: 'pr-grande-cae', de: 'prensa', cuando: 'despues', peso: 9, firma: DE_AFUERA, si: (m) => de(m).gane && de(m).puesto < 11 && m.puesto > 25,
    texto: gira((m) => `Le ganaste al ${mil(de(m).puesto)} del mundo. ¿Qué le dijiste en la red?`, (m) => `Sacaste al ${mil(de(m).puesto)} del mundo y se quedaron conversando en la red. Hasta se rio. ¿Qué le dijiste?`),
    salidas: [
      { t: 'Que gracias por el autógrafo', da: { conf: { hinchas: 9, agente: -4 }, animo: 4 }, dice: gira('Era broma, pero la foto de los dos riéndose en la red dio la vuelta al mundo.', 'La sala entera se rio. Al otro día llegó el autógrafo de verdad, y decía "de nada".') },
      { t: 'Queda entre él y yo', da: { conf: { hinchas: -4, amigo: 6 }, estado: ['confianza', 2] }, dice: gira('El camarín te mira distinto. Los periodistas inventan tres versiones.', 'Dos periodistas trataron de leer los labios. Uno entendió "gracias" y el otro, "cangrejo".') },
      { t: 'Que nos vemos el próximo mes', da: { conf: { hinchas: 6 }, estado: ['presion', 2], xp: 4 }, dice: gira('Sonó a cita. Ahora todos esperan que llegues a ella.', 'Lo pusieron de titular. Ahora hay gente contando los días.') },
    ],
  },
  {
    id: 'pr-tropiezo', de: 'prensa', cuando: 'despues', peso: 7, si: (m) => !de(m).gane && de(m).sorpresa < -0.45,
    texto: gira(
      'Eras el favorito y te vas hoy. ¿Cuándo se torció?',
      'Afuera ya tenían tu próximo partido escrito en la pizarra. ¿En qué momento se te fue este?',
      'Hoy eras tú el que tenía que ganar. ¿Cuándo empezó a complicarse?',
    ),
    salidas: [
      { t: 'Cuando miré con quién seguía', da: { conf: { hinchas: 6, entrenador: -7 } }, dice: gira(
        (m) => `Era lo que todos sospechaban. Que lo dijeras tú, gustó. A ${profe(m)}, nada.`,
        (m) => `Lo anotan tal cual. ${profe(m)} te recuerda que el cuadro se mira de a un partido.`,
        (m) => `En la primera fila asienten. En la última, ${profe(m)} se tapa la cara.`,
      ) },
      { t: 'Él jugó el partido de su vida', da: { animo: 5, conf: { hinchas: -5 } }, dice: gira(
        'Puede ser. Pero ya van varios que juegan contigo el partido de su vida.',
        'Se lo fueron a contar al tiro, y te mandó las gracias. A la sala le supo a poco.',
        'Cierto o no, dormiste mejor que los que tuvieron que escribirlo.',
      ) },
      { t: 'Gano cuatro y hablamos', da: { conf: { entrenador: 4 }, promete: promesa('cuatro', 'hinchas', 'Ganar 4 partidos después del tropiezo', { tipo: 'ganar', n: 4 }, 6, { conf: { hinchas: 8 }, animo: 6, fama: 0.02 }, { conf: { hinchas: -7 }, animo: -3 }, 'Cuatro ganados. Volviste a la sala y esta vez las preguntas las hiciste tú.', 'No fueron cuatro. Nadie te lo recordó, y eso fue casi peor.') }, dice: gira('Te paras y te vas. Quedó grabado, así que corre el plazo.', 'Alguien se anota un cuatro en la mano, a falta de papel. Corre el plazo.') },
    ],
  },
  // Finales y copas
  {
    id: 'pr-final-perdida', de: 'prensa', cuando: 'despues', peso: 8, si: (m) => !de(m).gane && de(m).falta === 0,
    texto: gira(
      (m) => `Segundo en ${elTorneo(de(m))}. ¿Cuánto dura una final perdida?`,
      (m) => `A un partido de ser campeón ${delTorneo(de(m))}. ¿Hasta cuándo duele?`,
      'En la premiación miraste la copa de reojo. ¿Hasta cuándo te va a dar vueltas?',
    ),
    salidas: [
      { t: 'Lo que dure la bandeja en la pieza', da: { conf: { hinchas: 7 }, animo: -4 }, dice: gira('La diste vuelta contra la pared. Alguien del hotel le sacó una foto.', 'Duró dos noches. Después pusiste fruta encima y se veía bastante bien.') },
      { t: 'Hasta que alguien pague la comida', da: (m) => ({ animo: 6, plata: -vale(m, 0.3, 700) }), dice: gira('Pagaste tú, para doce. Fue la mejor final perdida de tu vida.', 'Pagaste tú. En el postre ya contabas el partido como si lo hubieras ganado.') },
      { t: 'Hasta la próxima que juegue', da: { conf: { entrenador: 4 }, promete: promesa('otra-final', 'hinchas', 'Volver a jugar una final', { tipo: 'ronda', falta: 1 }, 16, { conf: { hinchas: 8 }, animo: 7 }, { conf: { hinchas: -5 } }, 'Otra final. Esta vez entraste sin mirar la copa.', 'Pasaron los meses y la revancha no llegó.') }, dice: 'Lo dijiste con la bandeja bajo el brazo. Ya hay quienes buscan la fecha en el calendario.' },
    ],
  },
  {
    id: 'pr-primer-titulo', de: 'prensa', cuando: 'despues', peso: 12, una: true, si: (m) => copa(m) && m.titulos === 1 && m.hizo('de-cero'),
    texto: 'El primer título de tu vida. ¿A quién llamas primero?',
    salidas: [
      { t: 'A mi casa, si es que contestan', da: { conf: { casa: 12, entrenador: -4 } }, dice: 'Contestan todos a la vez. No se entiende nada y es lo mejor de la noche.' },
      { t: 'A quien me entrena, primero', da: { conf: { entrenador: 12, casa: -5 } }, dice: (m) => `${m.equipo.entrenador ? 'Estaba al lado tuyo. Contestó igual, con algo en el ojo.' : 'Don Lalo contestó al primer timbre y estuvo un minuto sin hablar.'} En tu casa se enteraron por la radio.` },
      { t: 'Al que dijo que no me alcanzaba', da: { conf: { hinchas: 10, casa: -4 }, animo: 5 }, dice: 'Todo el mundo busca quién fue. No lo vas a decir nunca. En tu casa siguen esperando.' },
    ],
  },
  {
    id: 'pr-titulo', de: 'prensa', cuando: 'despues', peso: 6, cada: 30, si: (m) => copa(m) && (m.titulos > 1 || !m.hizo('de-cero')) && !grande(m),
    texto: gira(
      (m) => (m.titulos > 1 && m.hizo('de-cero') ? `Con esta van ${m.titulos} copas. ¿Dónde las guardas?` : 'Esa copa no cabe en ninguna maleta. ¿Dónde la vas a guardar?'),
      'La copa viene con caja, llave y un papel que dice que no se moja. ¿Dónde va a vivir?',
      (m) => `Campeón ${delTorneo(de(m))}. Pregunta de la señora que limpia la sala: ¿y dónde pone uno una cosa así?`,
    ),
    salidas: [
      { t: 'En la cocina, con fideos', da: { conf: { hinchas: 7, agente: -5 } }, dice: gira('Mandaste la foto y era verdad. Tu representante pide, por favor, una repisa.', 'Cupieron dos paquetes, con salsa. Tu representante todavía no lo supera.') },
      { t: 'Se la lleva el que me encuerda', da: { conf: { entrenador: 6, hinchas: -4 }, animo: 4 }, dice: (m) => (Object.keys(m.equipo).length > 2 ? 'La mitad de tu equipo discute a quién le toca la siguiente. Buena señal.' : 'Está en su mesón, al lado de la máquina. Cuenta que la ganó él, y hay clientes que le creen.') },
      { t: 'Al lado del hueco de la próxima', da: { estado: ['presion', 2], conf: { hinchas: 5 }, promete: promesa('hueco', 'hinchas', 'Ganar otro título', { tipo: 'ronda', falta: 0 }, 20, { conf: { hinchas: 8 }, fama: 0.05 }, { conf: { hinchas: -5 } }, 'El hueco duró poco. Vas a necesitar otra repisa.', 'El hueco sigue ahí. Las visitas lo miran de reojo.') }, dice: 'Ya tienes mueble y te falta la copa. Queda dicho.' },
    ],
  },
  {
    id: 'pr-titulo-grande', de: 'prensa', cuando: 'despues', peso: 12, cada: 30, firma: DE_AFUERA, si: (m) => copa(m) && grande(m),
    texto: gira(
      (m) => `Campeón ${delTorneo(de(m))}. Mañana, a las ocho, ¿qué vas a estar haciendo?`,
      'Esa copa pesa casi ocho kilos y desde hoy es tuya. ¿Dónde te encontramos mañana temprano?',
      (m) => `Se apagaron los focos y sigues con la copa en la mano. ¿Cómo va a ser tu primera mañana de campeón ${delTorneo(de(m))}?`,
    ),
    salidas: [
      { t: 'Durmiendo con la copa', da: { energia: 8, conf: { hinchas: 5, entrenador: -6 } }, dice: gira('La copa despierta con marcas de almohada. El entrenamiento de las nueve quedó sin alumno.', 'Durmieron hasta las once, tú y la copa. Ella ocupó más cama.') },
      { t: 'Desayunando con los pasapelotas', da: { conf: { hinchas: 10 }, energia: -6 }, dice: gira('Fueron todos. Pidieron panqueques, y uno te preguntó si podía tocar la raqueta.', 'Llegaron veintidós, con hambre de final. Uno se durmió con la copa de sombrero.') },
      { t: 'Sacando fotos para las marcas', da: { plata: 1.5, fama: 0.05, energia: -8, conf: { hinchas: -4 } }, dice: gira('Cuatro cambios de ropa y tres idiomas. La cuenta crece, el sueño no.', 'Sonreíste en seis lugares distintos. En el último, la única fresca era la copa.') },
    ],
  },
  // Rachas
  {
    id: 'pr-racha-buena', de: 'prensa', cuando: 'despues', peso: 6, si: (m) => de(m).gane && m.racha > 6,
    texto: gira(
      (m) => `${m.racha} partidos sin perder. ¿Tienes alguna cábala?`,
      (m) => `Van ${m.racha} seguidos y en el camarín dicen que tienes una cábala. ¿Se puede saber cuál es?`,
      (m) => `Con ${m.racha} triunfos en fila ya no parece casualidad. ¿Cuál es la cábala?`,
    ),
    salidas: [
      { t: 'Los mismos calcetines. Lavados', da: { conf: { hinchas: 8 }, estado: ['presion', 1] }, dice: gira('Ahora te mandan calcetines de todas partes. Y tú no te atreves a usar otros.', 'Al otro día la mitad del camarín lava calcetines en el lavamanos.', 'Una abuela te tejió doce pares iguales. Van a durar más que la racha.') },
      { t: 'La siesta, y no la negocio', da: { energia: 8, conf: { agente: -5 } }, dice: gira('Tu representante mueve tres entrevistas. Todas eran a las cuatro.', 'Desde hoy hay un letrero en tu puerta. Dice "no" en cinco idiomas.', 'Publicaron tu horario de siesta. Entre tres y cuatro ya no te llama ni tu mamá.') },
      { t: 'Si la digo, se acaba', da: { animo: 5, conf: { hinchas: -4 } }, dice: gira('Te miran raro. Tú tocas madera debajo de la mesa.', 'Te ofrecieron chocolates por el dato. Aceptaste solo los chocolates.', 'Quedaron seis teorías en la sala. Una incluye un pato.') },
    ],
  },
  {
    id: 'pr-racha-mala', de: 'prensa', cuando: 'despues', peso: 7, si: (m) => !de(m).gane && m.racha < -3,
    texto: gira(
      (m) => `${-m.racha} derrotas seguidas. ¿Cómo se sale de esto?`,
      (m) => `Van ${-m.racha} seguidas sin ganar. ¿Cómo se corta algo así?`,
    ),
    salidas: [
      { t: 'Ganando uno, el que sea', da: { conf: { entrenador: 5 }, promete: promesa('uno', 'entrenador', 'Cortar la mala racha', { tipo: 'ganar', n: 1 }, 5, { animo: 10, conf: { entrenador: 5 } }, { animo: -6 }, 'Uno. El que fuera. Se te soltó hasta la espalda.', 'Todavía no llega. En tu equipo dicen que falta poco, igual que la semana pasada.') }, dice: 'Corto y claro. Hasta los que venían a pegarte bajaron el lápiz.' },
      { t: 'Con una semana sin raqueta', da: { energia: 8, animo: 5, conf: { entrenador: -7 } }, dice: (m) => `La raqueta se queda en el bolso. A ${profe(m)} nadie le había avisado.` },
      { t: 'Si lo supiera, no estaría aquí', da: { conf: { hinchas: 7 }, animo: -4 }, dice: 'Nadie esperaba tanta verdad. Se te acercan tres personas a la salida.' },
    ],
  },
  // El rival y el amigo
  {
    id: 'pr-rival-gane', de: 'prensa', cuando: 'despues', peso: 8, cada: 40, si: (m) => conRival(m) && de(m).gane && m.contraRival[0] + m.contraRival[1] > 1,
    texto: gira((m) => `Le ganaste a ${m.rival} y van ${m.contraRival.join('-')}. ¿Esto ya es personal?`, (m) => `Tú y ${m.rival} van ${m.contraRival.join('-')}, y cada vez llega más gente a verlos. ¿Esto ya es personal?`),
    salidas: [
      { t: 'Con él, hasta el calentamiento', da: (m) => ({ conf: { rival: -10, hinchas: 8 }, vuelve: { carta: 'rv-leyo', entre: [1, 3], dato: { torneo: elTorneo(de(m)), dicho: 'con él, hasta el calentamiento' } } }), dice: gira('Titular asegurado. En el pasillo, él ya lo está leyendo.', 'Lo dijiste sonriendo, pero escrito se lee sin la sonrisa. Y él ya lo leyó.') },
      { t: 'Me obliga a jugar mejor. Es útil', da: { conf: { rival: 9, hinchas: -4 }, xp: 3 }, dice: gira('¿Útil? A la gente le supo a poco. A él le llegó, y le gustó.', 'Un periodista bostezó. Él, en cambio, recortó la frase y la guardó.') },
    ],
  },
  {
    id: 'pr-rival-perdi', de: 'prensa', cuando: 'despues', peso: 8, cada: 40, si: (m) => conRival(m) && !de(m).gane,
    texto: gira((m) => `${m.contraRival[1] > 1 ? `Otra vez ${m.rival}` : `Te ganó ${m.rival}`}. ¿Qué tiene él que no tengan los demás?`, (m) => `${m.contraRival[1] > 1 ? `Cada vez que aparece ${m.rival} se te complica la tarde` : `Apareció ${m.rival} y se te complicó la tarde`}. ¿Qué tiene?`),
    salidas: [
      { t: 'Hoy tuvo más piernas que yo', da: { conf: { rival: 8, hinchas: -4 }, estado: ['fondo', 2] }, dice: gira('Te duele decirlo y se te queda dando vueltas. Mañana hay cerro.', 'Te escuchó desde el pasillo y levantó el pulgar. Mañana hay cerro igual.') },
      { t: 'Suerte conmigo. Se le va a acabar', da: (m) => ({ conf: { rival: -9, hinchas: 7 }, vuelve: { carta: 'rv-leyo', entre: [1, 3], dato: { torneo: elTorneo(de(m)), dicho: 'tiene suerte conmigo' } } }), dice: gira('Alguien se lo lee en voz alta mientras se cambia. Deja la polera a medio poner.', 'Lo repitieron tres veces en la radio. A la tercera, él subió el volumen.') },
      { t: 'Mi número de teléfono, parece', da: { conf: { hinchas: 7, rival: 4 }, animo: -4 }, dice: gira('Risa general. Es la clase de chiste que uno hace para no contestar.', 'Un periodista pidió el número. Le diste el tuyo, y ahora te escribe a ti.') },
    ],
  },
  {
    id: 'pr-amigo', de: 'prensa', cuando: 'despues', peso: 9, cada: 40, si: (m) => de(m).apellido === m.amigo && !conRival(m),
    texto: gira((m) => `${m.amigo} y tú viajan juntos. ¿Cómo es la vuelta después de ${de(m).gane ? 'ganarle' : 'perder con él'}?`, (m) => `Con ${m.amigo} compartes hasta la pasta de dientes, y hoy ${de(m).gane ? 'le ganaste' : 'te ganó'}. ¿Cómo se viaja juntos después de eso?`),
    salidas: [
      { t: 'El que gana maneja', da: { conf: { amigo: 8 }, energia: -5 }, dice: gira('Fueron cuatro horas de camino y tres de reírse del mismo punto.', 'Se perdieron dos veces y ninguno quiso preguntar. Vieron amanecer en una bencinera.') },
      { t: 'Con audífonos, los dos', da: { conf: { amigo: -6 }, energia: 5, xp: 2 }, dice: gira('Llegaron descansados y sin hablar. Ninguno de los dos quiso ser el primero.', 'Durmieron todo el camino. En la última curva compartieron un chicle, sin mirarse.') },
    ],
  },
  // La casa
  {
    id: 'pr-local-gane', de: 'prensa', cuando: 'despues', peso: 7, si: (m) => !!m.juegas?.local && de(m).gane,
    texto: gira(
      'Ganaste en tu país. Cuando te gritan, ¿empuja o pesa?',
      'Se oía tu nombre desde el estacionamiento. Tanto grito, ¿empuja o pesa?',
      'Hoy cantaron hasta los que vendían maní. Jugar en casa, ¿empuja o pesa?',
    ),
    salidas: [
      { t: 'Empuja. Que griten más', da: { conf: { hinchas: 10 }, estado: ['presion', 2] }, dice: gira(
        (m) => `Pediste ruido y te lo van a dar. ${de(m).falta > 0 ? 'En el próximo no cabe nadie más.' : 'El próximo año van a poner más graderías.'}`,
        (m) => `${de(m).falta > 0 ? 'Para el próximo partido' : 'A la salida'} apareció un bombo. Dicen que lo trajo tu vecino.`,
      ) },
      { t: 'Pesa. Vi a mi profe de básica', da: { conf: { casa: 8, hinchas: 4 }, animo: -3 }, dice: gira('Estaba ahí de verdad, en la fila cuatro. Desde ahora la buscas en cada cambio de lado.', 'Te mandó un papel doblado con uno de la reja. Decía "muy bien", con timbre.') },
      { t: 'No los oigo, y es mejor', da: { conf: { hinchas: -7 }, estado: ['confianza', 2] }, dice: gira('Era un elogio a tu cabeza. Se entendió como otra cosa.', 'Lo dijiste por concentrado. En la reja te gritaron más fuerte, por si acaso.') },
    ],
  },
  {
    id: 'pr-local-perdi', de: 'prensa', cuando: 'despues', peso: 7, si: (m) => !!m.juegas?.local && !de(m).gane,
    texto: gira('Se te fue frente a tu gente. ¿Qué les dices a los que pagaron entrada?', 'Estaban tu familia, tu barrio y tu profesora de básica. ¿Qué les dices después de perder?'),
    salidas: [
      { t: 'Que el lunes hago clase gratis', da: { conf: { hinchas: 11 }, energia: -9 }, dice: gira('Llegaron ochenta niños y un señor de sesenta. Te fuiste con la mano hinchada de firmar.', 'Llegaron sesenta. Tu profesora de básica pasó lista, y faltaban dos.') },
      { t: 'Que a mí también me dolió', da: { conf: { hinchas: 5, casa: 4 }, animo: -5 }, dice: gira('Se te cortó un poco la voz. Nadie preguntó más.', 'Hubo un segundo de silencio y después aplaudieron. En la sala de prensa eso no pasa.') },
      { t: 'Que así es esto', da: { animo: 5, conf: { hinchas: -7 } }, dice: gira('Tienes razón, pero hoy nadie quería escucharla.', 'Es verdad, pero tu barrio esperaba algo más que cuatro palabras.') },
    ],
  },
  // La edad y el camino
  {
    id: 'pr-veterano', de: 'prensa', cuando: 'despues', peso: 6, cada: 60, si: (m) => m.edad > 33 && de(m).gane && de(m).falta < 4,
    texto: gira(
      (m) => `Tienes ${m.edad} y sigues aquí. ¿Hasta cuándo?`,
      (m) => `${m.edad} años, y hoy corriste como de veinte. ¿Hasta cuándo te vemos?`,
      'Hay gente en este cuadro que no caminaba cuando partiste. ¿Hasta cuándo sigues?',
    ),
    salidas: [
      { t: 'Hasta que me gane un niño', da: { conf: { hinchas: 7, casa: -4 } }, dice: gira('El lunes había seis en la puerta del club, con raqueta. En tu casa esperaban otra respuesta.', 'Desde ese día los niños te miran midiéndote. En tu casa esperaban otra respuesta.') },
      { t: 'Cuando avise, van a saber', da: { conf: { hinchas: 5 }, fama: -0.03, animo: 5 }, dice: 'A los hinchas les bastó. A las marcas, la palabra "avise" les quitó el sueño.' },
      { t: 'Pregúntele a mi rodilla', da: { conf: { hinchas: 5, entrenador: -5 }, energia: 3 }, dice: 'La sala se ríe. El próximo rival ya sabe a qué lado tirarte las dejadas.' },
    ],
  },
  {
    id: 'pr-juvenil', de: 'prensa', cuando: 'despues', peso: 6, cada: 60, si: (m) => m.edad < 20 && de(m).gane && (de(m).falta < 2 || de(m).sorpresa > 0.3),
    texto: gira((m) => `Tienes ${m.edad}. ¿Qué haces cuando no estás en la cancha?`, (m) => `Con ${m.edad} años, ¿cómo es un día tuyo sin partido?`, (m) => `Tienes ${m.edad} y ya firmas autógrafos. ¿Qué haces cuando se van todos?`),
    salidas: [
      { t: 'Estudio en los aeropuertos', da: { conf: { casa: 9 }, energia: -5 }, dice: gira('Tu mamá lo publica con tres corazones. Ahora vas a tener que estudiar de verdad.', 'Te pidieron que mostraras el cuaderno. Estaba, y tenía migas.', 'Una profesora corrigió la entrevista y te la mandó con nota. Pasaste.') },
      { t: 'Juego tenis, pero en el teléfono', da: { conf: { hinchas: 8, entrenador: -5 } }, dice: gira((m) => `Pierdes más ahí que en la cancha. ${profe(m)} te pide la clave.`, (m) => `Esa noche te retaron cuatro niños. Perdiste con los cuatro, y ${profe(m)} se enteró.`, (m) => `Dijiste tu usuario en vivo. Ahora tienes nueve mil retos pendientes y uno de ${profe(m)}.`) },
      { t: 'Duermo. Mucho', da: { energia: 7, conf: { agente: -4 } }, dice: gira('Una marca de colchones pidió tu número. Tu representante todavía no decide si reírse.', 'Al otro día te esperaban con una almohada de regalo. Tu representante se la quedó.', 'Fue la respuesta favorita de la semana. Tu representante dice que el sueño no vende, y bosteza.') },
    ],
  },
  {
    id: 'pr-bajon', de: 'prensa', cuando: 'despues', peso: 6, cada: 60, si: (m) => m.mejor < 121 && m.puesto > m.mejor * 2.4 && m.puesto > 20,
    texto: gira((m) => `Fuiste ${mil(m.mejor)} del mundo y hoy vas ${mil(m.puesto)}. ¿Se echa de menos?`, (m) => `Te vimos ${mil(m.mejor)} del mundo, y hoy apareces ${mil(m.puesto)}. ¿Cómo se lleva eso?`),
    salidas: [
      { t: 'Se echa de menos el hotel', da: { conf: { hinchas: 7, agente: -6 } }, dice: gira('Les hizo gracia. Tu representante pasa la tarde explicándolo por teléfono.', 'Uno anotó el nombre del hotel. Tu representante no le vio la gracia.') },
      { t: 'Vuelvo. Anótelo', da: (m) => ({ conf: { hinchas: 5 }, promete: promesa('vuelvo', 'hinchas', `Volver a los ${mil(volver(m))} primeros`, { tipo: 'puesto', n: volver(m) }, 30, { conf: { hinchas: 9 }, fama: 0.08, animo: 8 }, { conf: { hinchas: -6 }, animo: -4 }, 'Volviste, y el que lo anotó te mostró la hoja con la fecha.', 'La hoja sigue guardada. El número todavía no.') }), dice: gira('Lo anota de verdad, con fecha y subrayado.', 'Anotado. Te pidió que lo firmaras tú también.') },
      { t: 'Ahora duermo mejor', da: { animo: 7, conf: { entrenador: -6 } }, dice: gira((m) => `Es cierto. Quien ahora no duerme es ${profe(m)}.`, (m) => `Se nota: las ojeras ya no están. Ahora las tiene ${profe(m)}.`) },
    ],
  },
  {
    id: 'pr-torneo-chico', de: 'prensa', cuando: 'despues', peso: 7, cada: 60, firma: 'Radio del club', si: (m) => chico(m) && m.mejor < 70 && de(m).gane && de(m).falta < 2,
    texto: (m) => `Usted jugó en las canchas más grandes del mundo. ¿Qué hace aquí, en ${elTorneo(de(m))}?`,
    salidas: [
      { t: 'Vine por los sándwiches', da: { conf: { hinchas: 8, agente: -4 } }, dice: 'La señora del quiosco no te deja pagar más. Subes medio kilo y seis mil seguidores.' },
      { t: 'Aquí se aprende a ganar de nuevo', da: { conf: { entrenador: 6 }, estado: ['confianza', 2], animo: -3 }, dice: 'Se hace un silencio lindo. Decirlo en voz alta costó más que el partido.' },
    ],
  },
  {
    id: 'pr-cansado', de: 'prensa', cuando: 'despues', peso: 5, si: (m) => !de(m).gane && m.energia < 38,
    texto: 'Al final no te quedaban piernas. ¿Estás jugando demasiado?',
    salidas: [
      { t: 'Juego lo que cuesta el pasaje', da: { conf: { hinchas: 7, agente: -5 } }, dice: 'Más de uno en la sala hizo la cuenta por primera vez. Tu representante cambia de tema.' },
      { t: 'Sí. Me voy a dormir', da: { energia: 8, fama: -0.02 }, dice: 'Te paraste en la tercera pregunta. El auspiciador del cartel de atrás quedó esperando.' },
      { t: 'Eso se arregla corriendo', da: { conf: { entrenador: 5 }, estado: ['fondo', 3], energia: -6 }, dice: 'Al otro día hay cerro, por hablador.' },
    ],
  },
  {
    id: 'pr-sin-tecnico', de: 'prensa', cuando: 'despues', peso: 5, cada: 80, si: (m) => !m.equipo.entrenador && de(m).gane && de(m).falta < 2,
    texto: 'En tu palco no hay ningún entrenador. ¿Quién te dice lo que tienes que hacer?',
    salidas: [
      { t: 'Don Lalo, por teléfono', da: { conf: { entrenador: 9 }, energia: -3 }, dice: 'Al rato suena el teléfono. Te retó veinte minutos por andar nombrándolo. Estaba feliz.' },
      { t: 'Mi mamá, y no sabe de tenis', da: { conf: { casa: 9, entrenador: -5 } }, dice: 'Le mandan micrófono para la próxima. Don Lalo pregunta si él está pintado.' },
      { t: 'Nadie, y todavía no me pierdo', da: { conf: { entrenador: -4, hinchas: 4 }, estado: ['confianza', 2] }, dice: 'Suena a película. Esa noche, solo en la pieza, suena distinto.' },
    ],
  },
  {
    id: 'pr-marca', de: 'prensa', cuando: 'despues', peso: 5, cada: 60, si: (m) => m.contratos.length > 0 && !de(m).gane && m.racha < -2,
    texto: gira((m) => `${m.contratos[0]} te tiene en todos los afiches y tú no ganas. ¿Te han llamado?`, (m) => `A la salida hay un cartel tuyo de ${m.contratos[0]}, enorme, y ya van ${-m.racha} derrotas. ¿Te han llamado?`),
    salidas: [
      { t: 'Sí, para saber si almorcé', da: { conf: { hinchas: 7, agente: -4 }, fama: -0.02 }, dice: gira('Gustó en la calle. En la oficina de la marca se rieron un poco menos.', 'Risas en la sala. Al otro día la marca te mandó un sándwich, y no quedó claro si era en serio.') },
      { t: 'Me vieron perder y siguen', da: { fama: 0.05, estado: ['presion', 2] }, dice: gira('Quedaron felices con la frase. Ahora hay que darles una foto con copa.', 'Salió en las noticias, con el cartel de fondo. Ahí estás sonriendo, y hay que estar a la altura.') },
    ],
  },
  // Hitos. Las marcas hito- las pone hitos(e), en diario.ts
  {
    id: 'pr-uno', de: 'prensa', cuando: 'despues', peso: 16, una: true, firma: DE_AFUERA, si: (m) => hito(m, 'uno') && m.puesto === 1,
    texto: 'Número uno del mundo. ¿A quién le vas a pedir que te trate igual que ayer?',
    salidas: [
      { t: 'A mi casa: hoy me toca la loza', da: { conf: { casa: 12, agente: -4 } }, dice: 'Lavaste la loza. Hay video, porque nadie te iba a creer.' },
      { t: 'A mi equipo, y ya empezaron', da: { conf: { entrenador: 12 }, energia: -6 }, dice: 'A las ocho en punto suena la puerta: canasto, conos y una torta con el número uno.' },
      { t: 'A nadie. Déjenme un día', da: { animo: 12, conf: { entrenador: -5 }, estado: ['presion', 2] }, dice: 'Un día entero de rey. Al siguiente, todos juegan contigo el partido de su vida.' },
    ],
  },
  {
    id: 'pr-cien', de: 'prensa', cuando: 'despues', peso: 14, una: true, si: (m) => hito(m, 'cien') && m.puesto < 101,
    texto: (m) => `Entraste a los cien mejores del mundo. ¿Qué cambia mañana?`,
    salidas: [
      { t: 'Que pido pieza para mí solo', da: { energia: 8, plata: -0.5, conf: { amigo: -5 } }, dice: 'Dormiste estirado por primera vez en años. Tu compañero de pieza dejó una nota y un calcetín.' },
      { t: 'Nada. Mañana hay canasto', da: { conf: { entrenador: 9 }, animo: -3 }, dice: 'Y había canasto. A media mañana te largaste a reír sin que nadie supiera de qué.' },
      { t: 'Que ahora quiero los cincuenta', si: (m) => m.puesto > 50, da: { conf: { hinchas: 6 }, promete: promesa('cincuenta', 'hinchas', 'Entrar a los 50 primeros', { tipo: 'puesto', n: 50 }, 52, { fama: 0.1, conf: { hinchas: 10 }, animo: 8 }, { conf: { hinchas: -5 } }, 'Cincuenta. El que preguntó ese día te manda un mensaje: "¿y ahora?".', 'Pasó el año y no fueron cincuenta. Cien tampoco era poco.') }, dice: 'Llevabas seis minutos entre los cien y ya te quedaba chico.' },
    ],
  },
  {
    id: 'pr-vuelta', de: 'prensa', cuando: 'despues', peso: 9, cada: 50, si: (m) => hito(m, 'vuelta'),
    texto: gira(
      (m) => `Volviste de la lesión y ${de(m).gane ? 'ganaste' : 'perdiste'}. ¿Qué fue lo peor de estar parado?`,
      (m) => `Tanto tiempo sin verte en una cancha, y hoy ${de(m).gane ? 'ganaste' : 'te tocó perder'}. ¿Qué fue lo que más costó de la espera?`,
      (m) => `Tantas semanas sin jugar, y hoy ${de(m).gane ? 'volviste ganando' : 'volviste con una derrota'}. ¿Qué es lo que no quieres repetir de este tiempo?`,
    ),
    salidas: [
      { t: 'Ver tenis en la tele', da: { conf: { hinchas: 7 }, energia: -3 }, dice: gira('Gritabas los puntos desde el sillón. Los vecinos lo confirman en directo.', 'Contaste que le hacías señas a la pantalla. En la sala, más de uno también lo hace.', 'Confesaste que le explicabas las jugadas al gato del vecino. El gato ya tiene entrevistas.') },
      { t: 'Que nadie me retara', da: { conf: { entrenador: 8 }, energia: -5 }, dice: gira((m) => `${profe(m)} lo compensa esa misma tarde.`, (m) => `${profe(m)} lo escuchó en directo. Llegó a la práctica con lista.`, (m) => `${profe(m)} se lo tomó en serio. Al otro día te retó hasta por cómo te amarras las zapatillas.`) },
      { t: 'Nada. Me hacía falta parar', da: { energia: 6, animo: 4, conf: { agente: -6 } }, dice: gira('A tu representante se le cae el café. A ti se te cae un peso de encima.', 'Tu representante sonrió con todos los dientes, y por debajo de la mesa te pisó un pie.', 'Lo dijiste en serio, y se notó. Tu representante borró una reunión que ya tenía lista.') },
    ],
  },
  {
    id: 'pr-debut-grande', de: 'prensa', cuando: 'despues', peso: 12, una: true, firma: DE_AFUERA, si: (m) => hito(m, 'grande') && de(m).cat === 'slam',
    texto: 'Tu primera vez en un Grand Slam. ¿Qué fue lo primero que miraste al entrar?',
    salidas: [
      { t: 'Si mi nombre estaba bien escrito', da: { conf: { casa: 6, hinchas: 5 }, animo: -3 }, dice: 'Estaba mal escrito. Lo arreglan esa noche y tu hermana guarda la foto de las dos versiones.' },
      { t: 'A mi rival. Vine a ganarle', da: { estado: ['confianza', 2], conf: { hinchas: -4, entrenador: 5 } }, dice: (m) => `No le cayó bien a todo el mundo. A ${profe(m)} se le escapó un "por fin".` },
      { t: 'El buffet de los jugadores', da: { conf: { hinchas: 8, entrenador: -5 }, energia: 4 }, dice: 'Había catorce tipos de pan. Los contaste, y los publicaste.' },
    ],
  },
];

/** El torneo que se esta jugando, contado dentro del ano. Es lo que se guarda en v.prensa cuando te preguntan. */
export const turnoPrensa = (e: Temporada) => e.ano * 100 + e.c!.vida!.torneos + (e.listo ? 0 : 1);
/** pasan: torneos de descanso entre una pregunta y otra. seguro: con este peso siempre preguntan; con menos, a veces. piso: si alguien ya te hablo esta semana, preguntan solo desde este peso. */
export const PAUTA = { pasan: 3, seguro: 9, filo: 2.4, piso: 8 };
/** Si despues de este partido hay pregunta, dice cual. m es mundo(e). No guarda nada y contesta lo mismo si se vuelve a llamar. */
export function tocaPrensa(e: Temporada, m: Mundo): string | undefined {
  const v = e.c?.vida, u = m.ultimo; if (!v || !u || u.hace > 0) return undefined; const hoy = turnoPrensa(e), mismo = Math.floor(v.prensa / 100) === e.ano; if (v.prensa > 0 && (mismo ? hoy - v.prensa : hoy % 100) < PAUTA.pasan) return undefined;
  const l = PRENSA.filter((c) => { const ya = v.vistas[c.id]; if ((v.ultimaCarta === v.va && (c.peso ?? 1) < PAUTA.piso) || (ya !== undefined && (c.una || v.va - ya < (c.cada ?? 52)))) return false; try { return !c.si || c.si(m); } catch { return false; } }); if (!l.length) return undefined;
  const llama = Math.max(...l.map((c) => c.peso ?? 1)), k = `${e.suerte}|${v.va}|${e.ganados + e.perdidos}`; if (suerteDe(`${k}|toca`) > Math.min(1, llama / PAUTA.seguro) ** PAUTA.filo) return undefined;
  let s = l.reduce((n, c) => n + (c.peso ?? 1) ** 1.6, 0) * suerteDe(`${k}|cual`); for (const c of l) if ((s -= (c.peso ?? 1) ** 1.6) <= 0) return c.id; return l.at(-1)!.id;
}
/** Abre la pregunta: desde aqui es una carta como cualquiera, con salidas(e) y responder(e, i) de mazo.ts. */
export function abrirPrensa(e: Temporada, id: string) { const v = e.c!.vida!; v.carta = { id }; v.vistas[id] = v.va; v.ultimaCarta = v.va; v.cuantas++; v.ultimoQuien = 'prensa'; v.prensa = turnoPrensa(e); }
