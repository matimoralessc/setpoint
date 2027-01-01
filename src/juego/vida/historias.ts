import { NOMBRE_ATR, type Atributos } from '../atributos';
import { vale } from './prensa';
import type { Carta, Cita, Efecto, Mundo } from './tipos';

/** Cada historia es una cadena. La primera carta sale sola una vez en la carrera; las demas llegan por vuelve y recuerdan en dato lo que elegiste. */
const HILOS: Record<string, number> = { obra: 44, pieza: 56, muneca: 44, dinero: 32, marco: 32, oferta: 32, fama: 32, boda: 34, ramiro: 34, pozo: 20, auto: 40, ultima: 42 };
/** La marca hilo-algo dice que esa historia esta en marcha. Se borra al terminar; si algo la corta, deja de contar a las semanas de arriba.
 *  Caben dos abiertas a la vez, nunca dos que se estorben, y pasan unas semanas entre el comienzo de una y el de la otra. */
const cabe = (m: Mundo, choca: string[] = [], tope = 2, aire = 7) => {
  const l = Object.keys(HILOS).map((h) => [h, m.hace(`hilo-${h}`)] as const).filter(([h, n]) => n < HILOS[h]);
  return l.length < tope && l.every(([h, n]) => n >= aire && !choca.includes(h));
};
const golpe = (nombre: string) => (Object.keys(NOMBRE_ATR) as (keyof Atributos)[]).find((k) => NOMBRE_ATR[k].toLowerCase() === nombre) ?? 'derecha';
const sube = (nombre: string, n: number): Partial<Atributos> => ({ [golpe(nombre)]: n });
const mio = (nombre: string) => (nombre === 'derecha' || nombre === 'volea' ? 'mía' : 'mío');
/** Con su articulo, para que calce despues de "en" o "de". */
const con = (t: string) => (/^(Challenger|Futuro)|Open$/.test(t) ? `el ${t}` : t.startsWith('Finales') ? `las ${t}` : t);
const de = (t: string) => `de ${t}`.replace('de el ', 'del ');
const sede = (x: Cita) => (x.cat === 'challenger' || x.cat === 'futuro' ? x.lugar : con(x.nombre));
const profe = (m: Mundo) => m.equipo.entrenador ?? 'don Lalo';
/** Las dobles faltas de verdad, si fueron muchas y hace poco. */
const dobles = (m: Mundo, n: number) => (m.ultimo?.jugado && m.ultimo.dobles >= n && m.ultimo.hace <= 3 ? `${m.ultimo.dobles} dobles faltas en ${con(m.ultimo.torneo)}.` : '');
/** Si les toca en los meses que siguen, la carta del cruce sale seguro y sabe como termino la historia. */
const cruce = (m: Mundo): Efecto['vuelve'] => ({ carta: 'pieza-cruce', entre: [1, 3], dato: { fin: m.dato.dije } });
const RAQUETAS = ['Korvanta', 'Névora', 'Brisalto', 'Orvélis'], CENA = 'promesa-cena-si';

/** El entrenador quiere cambiarte el saque. */
const OBRA: Carta[] = [
  { id: 'obra-1', de: 'entrenador', cuando: 'semana', una: true, peso: 3, si: (m) => m.va >= 5 && !m.lesion && m.edad <= 32 && m.fuerte !== 'saque' && cabe(m, ['muneca', 'oferta', 'pozo', 'marco']),
    texto: (m) => `${dobles(m, 5) || 'Miré tus saques en cámara lenta.'} El brazo llega tarde y se te va la mitad de la fuerza. Te desarmo el saque y lo armamos de nuevo. Un mes vas a sacar peor. Después, mucho mejor.`,
    salidas: [
      { t: 'Desarmémoslo entero', da: (m) => ({ estado: ['obra', 6], conf: { entrenador: 8 }, marca: 'hilo-obra', vuelve: { carta: 'obra-2', entre: [3, 4], dato: { modo: 'entero', profe: profe(m) } } }), dice: 'Grabé tu último saque viejo. Lo guardo para que después te rías.' },
      { t: 'Solo un ajuste chico', da: (m) => ({ estado: ['obra', 2], xp: 3, marca: 'hilo-obra', vuelve: { carta: 'obra-4', entre: [5, 7], dato: { modo: 'ajuste', profe: profe(m) } } }), dice: 'Te muevo el lanzamiento dos dedos, nada más. Y miramos qué pasa.' },
      { t: 'Mi saque no se toca', da: (m) => ({ animo: 4, conf: { entrenador: -7 }, vuelve: { carta: 'obra-4', entre: [11, 16], dato: { modo: 'no', profe: profe(m) } } }), dice: 'Es tu saque. Guardo el video por si algún día me lo pides.' },
    ] },
  { id: 'obra-2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => (m.dato.profe !== profe(m) ? `Leí las notas de ${m.dato.profe} sobre tu saque: quedó a medio armar. Es la peor parte, porque el brazo olvidó el viejo y todavía no aprende el nuevo. ¿Seguimos?` : `${dobles(m, 4) || (m.racha <= -2 ? `${-m.racha} derrotas seguidas con el saque nuevo.` : 'Vamos en la mitad.')} El brazo olvidó el viejo y todavía no aprende este. Es la peor parte, justo donde casi todos se devuelven. ¿Y tú?`),
    salidas: [
      { t: 'Sigo hasta terminar', da: (m) => ({ estado: ['obra', 6], energia: -6, conf: { entrenador: 8 }, vuelve: { carta: 'obra-3', entre: [4, 6], dato: { modo: 'entero', profe: profe(m) } } }), dice: 'Doscientos saques más, entonces. Mañana te va a doler todo y en un mes vas a entender.' },
      { t: 'Nuevo al entrenar, viejo al jugar', da: (m) => ({ quita: 'obra', energia: -12, vuelve: { carta: 'obra-3', entre: [9, 12], dato: { modo: 'lento', profe: profe(m) } } }), dice: 'Se puede. Es como hablar dos idiomas a la vez: demora el doble y cansa más.' },
      { t: 'Vuelvo a mi saque de siempre', da: (m) => ({ quita: 'obra', animo: 6, conf: { entrenador: -9 }, vuelve: { carta: 'obra-4', entre: [6, 9], dato: { modo: 'medias', profe: profe(m) } } }), dice: 'Queda a medio camino, no perdido. Si un día quieres terminarlo, sé dónde quedamos.' },
    ] },
  { id: 'obra-3', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `${m.dato.modo === 'lento' ? 'Demoró el doble, como tú quisiste, pero quedó.' : m.dato.modo === 'segunda' ? 'A la segunda sí.' : 'Se acabó la obra.'} Puse el video viejo al lado del nuevo y no parece el mismo jugador. Falta la última vuelta de tuerca, y la eliges tú: ¿más fuerte o más seguro?`,
    salidas: [
      { t: 'Más fuerte. Quiero aces', da: { sube: { saque: 3 }, estado: ['hombro', 3], quita: 'obra', borra: 'hilo-obra' }, dice: 'Ahí lo tienes. El hombro va a reclamar unos partidos: ese es el precio.' },
      { t: 'Más seguro en los apuros', da: { sube: { saque: 2, mente: 1 }, quita: 'obra', borra: 'hilo-obra' }, dice: 'Con 30-40 vas a meter el primero. Eso no sale en los videos, pero gana partidos.' },
    ] },
  { id: 'obra-4', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => { const otro = m.dato.profe !== profe(m); return m.dato.modo === 'ajuste' ? 'Con el ajuste ganaste unos kilómetros y nadie se dio cuenta. Pero vi el saque que hay más abajo, y es otra cosa. ¿Vamos por él o lo dejamos aquí?' : m.dato.modo === 'medias' ? `${otro ? `En las notas de ${m.dato.profe}, tu saque quedó` : 'Me quedó dando vueltas tu saque. Quedó'} justo a la mitad, cuando quisiste volver atrás. Así, a medias, estorba. ¿Lo terminamos o lo dejamos ahí?` : otro ? `${m.dato.profe} dejó anotado que tu saque no se toca. Yo no estaba, así que pregunto de nuevo: ¿lo desarmamos y lo armamos bien? Un mes sacando peor, después mucho mejor.` : `Hace meses me dijiste que tu saque no se toca, y te hice caso. ${dobles(m, 4) || 'En los videos sigo viendo lo mismo.'} Pregunto una vez más y no insisto: ¿lo desarmamos?`; },
    salidas: [
      { t: 'Hagámoslo bien, entero', da: (m) => ({ estado: ['obra', 6], conf: { entrenador: 7 }, marca: 'hilo-obra', vuelve: m.dato.modo === 'no' ? { carta: 'obra-2', entre: [3, 4], dato: { modo: 'entero', profe: profe(m) } } : { carta: 'obra-3', entre: [5, 7], dato: { modo: 'segunda', profe: profe(m) } } }), dice: (m) => (m.dato.modo === 'no' ? 'Por fin. Traigo el balde.' : 'Van a ser unas semanas feas. Tráete paciencia y una toalla extra.') },
      { t: 'Que se quede como está', da: (m) => (m.dato.modo === 'ajuste' ? { sube: { saque: 1 }, quita: 'obra', borra: 'hilo-obra' } : m.dato.modo === 'medias' ? { sube: { mente: 1 }, conf: { entrenador: -4 }, borra: 'hilo-obra' } : { sube: { saque: 1 }, conf: { entrenador: -5 } }), dice: (m) => (m.dato.modo === 'ajuste' ? 'Listo. Un poco mejor y sin sufrir. También se puede trabajar así.' : m.dato.modo === 'medias' ? 'Entonces ese saque es tuyo y no te lo discute nadie. Ni yo.' : 'Entonces lo pulimos como es: tu gesto, tu ritmo y un poco más de efecto. Caso cerrado.') },
    ] },
];

/** El companero de pieza. La carta del cruce sale cuando de verdad te toca contra el: antes de que termine la historia, o despues, y entonces recuerda como quedaron. */
const PIEZA: Carta[] = [
  { id: 'pieza-1', de: 'amigo', cuando: 'llegada', una: true, peso: 6, si: (m) => m.puesto > 60 && !!m.juegas && cabe(m),
    texto: 'Encontré pieza a diez cuadras del club: dos camas, una ventana y un ventilador que suena. Si vienes, sale la mitad. Te aviso: ronco, pero con ritmo.',
    salidas: [
      { t: 'Voy. Yo elijo cama', da: (m) => ({ plata: vale(m, 0.4, 900), conf: { amigo: 10 }, estado: ['maldormido', 1], marca: 'hilo-pieza', vuelve: { carta: 'pieza-2', entre: [4, 7], dato: { donde: sede(m.juegas ?? m.torneo), hice: 'pieza' } } }), dice: 'Trato hecho. La buena es la que no está al lado del ventilador. Suerte adivinando.' },
      { t: 'Prefiero dormir solo', da: (m) => ({ plata: -vale(m, 0.4, 900), estado: ['fresco', 2], conf: { amigo: -5 }, marca: 'hilo-pieza', vuelve: { carta: 'pieza-2', entre: [4, 7], dato: { donde: sede(m.juegas ?? m.torneo), hice: 'solo' } } }), dice: 'Te entiendo. Si escuchas un tractor en la noche, soy yo.' },
    ] },
  { id: 'pieza-2', de: 'amigo', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.hice === 'solo' ? `Al final en ${m.dato.donde} dormí solo y perdí igual.` : `Desde la pieza ${de(m.dato.donde)} que no gano un partido.`} Entrenador no tengo: tengo un tutorial y un primo. ¿Me prestas a ${profe(m)} dos horas a la semana? Yo pongo las pelotas. Tengo seis.`,
    salidas: [
      { t: 'Entrena con nosotros', da: (m) => ({ energia: -7, xp: 3, conf: { amigo: 10 }, vuelve: { carta: 'pieza-3', entre: [8, 12], dato: { hice: 'junto', profe: profe(m) } } }), dice: 'Llegué media hora antes. Una de las seis pelotas está mordida, pero bota.' },
      { t: 'Te regalo unas horas aparte', da: (m) => ({ plata: -vale(m, 1, 2500), conf: { amigo: 8 }, vuelve: { carta: 'pieza-3', entre: [8, 12], dato: { hice: 'horas', profe: profe(m) } } }), dice: 'Las anoté en la libreta de lo que te debo. Es una libreta gorda.' },
      { t: 'Esas horas las necesito yo', da: (m) => ({ xp: 4, conf: { amigo: -10 }, vuelve: { carta: m.conf('amigo') < 58 ? 'pieza-5' : 'pieza-3', entre: [9, 13], dato: { hice: 'nada' } } }), dice: 'Tranquilo. Mi primo igual tiene ganas.' },
    ] },
  { id: 'pieza-cruce', de: 'amigo', cuando: 'antes', una: true, peso: 10, si: (m) => !!m.contra?.esAmigo && (m.conf('amigo') >= 30 || m.dato.fin === 'lejos'),
    texto: (m) => `${m.dato.fin === 'lejos' ? 'Nos tocó, y hace meses que no hablamos. Allá adentro no vamos a poder mirar el teléfono.' : m.dato.fin === 'vuelve' ? 'Nos tocó, compadre. Cerré la ferretería dos días para venir a esto.' : m.dato.fin === 'sigue' ? 'Nos tocó. Tú me pagaste el viaje para llegar hasta acá, y hoy te quiero ganar.' : m.dato.fin === 'sparring' ? 'Nos tocó. Te conozco todos los tiros, y tú me conoces todos los ronquidos.' : 'Nos tocó, compadre. Nunca sé si desearte suerte en estos casos.'} ¿El que pierde paga la cena, o hoy cada uno por su lado?`,
    salidas: [
      { t: 'El que pierde paga la cena', da: (m) => ({ conf: { amigo: 6 }, promete: { id: 'cena', a: 'amigo', texto: `Ganarle a ${m.amigo}: el que pierde paga la cena`, reto: { tipo: 'vencer', a: 'amigo' }, semanas: 1, bien: { plata: vale(m, 0.2, 60), animo: 5, xp: 3 }, mal: { plata: -vale(m, 0.3, 90), conf: { amigo: 5 } }, diceBien: 'Pago yo. Pediste postre y café solo para que me doliera.', diceMal: 'Te tocó pagar. Pedí postre, café y otro postre.' } }), dice: 'Hecho. Voy a mirar los precios antes de dormir, por si acaso.' },
      { t: 'Hoy, cada uno por su lado', da: { estado: ['mente', 1], conf: { amigo: -6 } }, dice: 'Dale. Te saludo después del último punto.' },
    ] },
  { id: 'pieza-3', de: 'amigo', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.hice === 'nada' ? 'Me las arreglé con el tutorial y mi primo.' : `Con ${m.dato.profe} aprendí más en un mes que en tres años, y no alcanza.`} Cuarta clasificación que pierdo en el tercer set. Mi papá me guarda un puesto en la ferretería. Dime la verdad: ¿sigo?`,
    salidas: [
      { t: 'Sigue. El próximo viaje lo pago yo', da: (m) => ({ plata: -vale(m, 0.8, 2500), conf: { amigo: 9 }, vuelve: { carta: 'pieza-4', entre: [15, 22], dato: { dije: 'sigue', puesto: `${m.puesto}` } } }), dice: 'Un año más, entonces. Si me va mal, la ferretería la atiendes tú.' },
      { t: 'Vente de sparring conmigo', da: (m) => ({ plata: -vale(m, 1.5, 15000), xp: 4, conf: { amigo: 7 }, vuelve: { carta: 'pieza-4', entre: [9, 13], dato: { dije: 'sparring' } } }), dice: '¿En serio? Te aviso que no regalo ni el peloteo.' },
      { t: 'Hazle caso a tu papá', da: { conf: { amigo: -8 }, estado: ['mente', 1], vuelve: { carta: 'pieza-4', entre: [15, 22], dato: { dije: 'vuelve' } } }, dice: 'Dolió. Pero eres el único que me lo dice de frente.' },
    ] },
  { id: 'pieza-4', de: 'amigo', cuando: 'semana', citada: true,
    texto: (m) => (m.dato.dije === 'sparring' ? `Hoy se acaba el trato. Cuando llegué, tu ${m.flojo} era un regalo. Ahora ya no te gano por ahí, y eso que le pongo empeño. ¿Qué hacemos?` : m.dato.dije === 'vuelve' ? 'Ahora atiendo la ferretería entre torneo y torneo. La plata ya no me aprieta y juego suelto: gano más que antes. Tenías razón, y me da rabia. ¿Vienes un sábado?' : m.puesto > 1.3 * +m.dato.puesto ? '¡Gané un Challenger! Y supe que tú vienes bajando. ¿Te acuerdas de quién me pagó el viaje? Ahora la pieza la pago yo. Con ventilador. ¿Qué hacemos primero?' : `¡Gané un Challenger! Yo, el ${m.hizo(CENA) ? 'que perdió contigo y pagó la cena' : 'de las cuatro clasificaciones perdidas'}. Lloré en la banca con la toalla en la cabeza. Tú me dijiste que siguiera. ¿Cómo celebramos?`),
    salidas: [
      { t: 'Juguemos dobles juntos', da: (m) => ({ sube: { volea: 2 }, energia: -8, conf: { amigo: 8 }, borra: 'hilo-pieza', vuelve: cruce(m) }), dice: 'Tú corres y yo cubro la red. Siempre fue así.' },
      { t: 'Cuéntame cómo lo haces', si: (m) => m.dato.dije !== 'sparring', da: (m) => ({ sube: { mente: m.dato.dije === 'vuelve' ? 2 : 1, fondo: 1 }, conf: { amigo: m.dato.dije === 'vuelve' ? 12 : 5 }, borra: 'hilo-pieza', vuelve: cruce(m) }), dice: 'Dejé de mirar el ranking y empecé a mirar la pelota. Y a dormir. Dormir harto.' },
      { t: 'Quédate conmigo todo el año', si: (m) => m.dato.dije === 'sparring', da: (m) => ({ plata: -2, sube: sube(m.flojo, 2), conf: { amigo: 12 }, borra: 'hilo-pieza', vuelve: cruce(m) }), dice: 'Ya. Pero la cama del ventilador es tuya.' },
    ] },
  { id: 'pieza-5', de: 'amigo', cuando: 'llegada', citada: true, si: (m) => !!m.juegas,
    texto: 'Nos vimos en la fila del desayuno y los dos miramos el teléfono. Todo por dos horas de cancha. Qué tontera, si me conoces hasta los ronquidos. ¿Lo dejamos así?',
    salidas: [
      { t: 'No. Siéntate, yo invito', da: (m) => ({ plata: -vale(m, 0.4, 80), conf: { amigo: 15 }, vuelve: { carta: 'pieza-3', entre: [4, 7], dato: { hice: 'nada' } } }), dice: 'Dale. Pero no hablemos de plata hasta el postre.' },
      { t: 'Así estamos bien', da: { conf: { amigo: -15 }, sube: { mente: 1 }, borra: 'hilo-pieza', vuelve: { carta: 'pieza-cruce', entre: [1, 3], dato: { fin: 'lejos' } } }, dice: 'Entonces que te vaya bien. Lo digo en serio.' },
    ] },
];

/** Jugar con dolor, tratarte u operarte. Lo que hagas al principio decide si el mes de reposo alcanza. */
const MUNECA: Carta[] = [
  { id: 'muneca-1', de: 'entrenador', cuando: 'semana', una: true, peso: 3, si: (m) => !m.lesion && m.va >= 22 && m.torneosAno >= 6 && cabe(m, ['obra', 'marco', 'oferta', 'pozo']),
    texto: 'En el video te tocas la muñeca después de cada revés. De cada uno. No te hagas el valiente conmigo: ¿desde cuándo te duele?',
    salidas: [
      { t: 'No es nada. Juego igual', da: { estado: ['muneca', 4], animo: 3, marca: 'hilo-muneca', vuelve: { carta: 'muneca-2', entre: [4, 6], dato: { hice: 'jugar' } } }, dice: 'Nada no es. Te voy a estar mirando esa mano.', azar: { p: 0.2, da: (m) => ({ lesion: ['Tendinitis en la muñeca', 4], plata: -vale(m, 0.5, 3500), marca: 'hilo-muneca', vuelve: { carta: 'muneca-2', entre: [5, 7], dato: { hice: 'parado' } } }), dice: 'Al tercer día no podías cerrar la mano. Cuatro semanas, sin discusión.', avisa: '1 de cada 5: cuatro semanas parado' } },
      { t: 'Paro dos semanas y me trato', da: (m) => ({ lesion: ['Muñeca en tratamiento', 2], plata: -vale(m, 0.5, 3500), conf: { entrenador: 6 }, marca: 'hilo-muneca', vuelve: { carta: 'muneca-3', entre: [5, 7], dato: { hice: 'parar' } } }), dice: 'Bien. Hielo, elástico y nada de raqueta. Ni para la foto.' },
      { t: 'Me infiltro y sigo', da: (m) => ({ plata: -vale(m, 0.5, 1500), conf: { entrenador: -4 }, marca: 'hilo-muneca', vuelve: { carta: 'muneca-2', entre: [5, 7], dato: { hice: 'infiltrar' } } }), dice: 'El pinchazo borra el dolor, no la lesión. Anota la fecha.' },
    ] },
  { id: 'muneca-2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `Llegó el examen. ${m.dato.hice === 'infiltrar' ? 'El pinchazo tapó el dolor y el tendón se siguió abriendo por debajo. La doctora quiere operar. Un mes de ejercicios también se puede, pero no promete nada.' : `${m.dato.hice === 'parado' ? 'Cuatro semanas de reposo y el tendón sigue abierto.' : 'Tendón abierto, y jugaste encima todas estas semanas.'} La doctora ve dos caminos: operar, o un mes de ejercicios y paciencia. Ninguno es bonito.`}`,
    salidas: [
      { t: 'Me opero', da: (m) => ({ lesion: ['Operación de muñeca', 10], plata: -vale(m, 2.5, 30000), vuelve: { carta: 'muneca-4', entre: [11, 13], dato: { hice: 'pronto' } } }), dice: 'Entras el jueves. Diez semanas sin raqueta. Yo llevo las revistas.' },
      { t: 'Un mes de paciencia', da: (m) => ({ lesion: ['Muñeca en reposo', 4], plata: -vale(m, 0.8, 6000), vuelve: { carta: m.dato.hice === 'infiltrar' ? 'muneca-5' : 'muneca-3', entre: [6, 8], dato: { hice: 'reposo' } } }), dice: 'Vas a apretar una pelota de goma hasta soñar con ella.' },
      { t: 'Vendaje, y sigo jugando', da: { estado: ['muneca', 10], conf: { entrenador: -8 }, vuelve: { carta: 'muneca-5', entre: [9, 13], dato: { hice: 'vendaje' } } }, dice: 'Te vendo, pero no te aplaudo. Esto se cobra después.' },
    ] },
  { id: 'muneca-3', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `${m.dato.hice === 'parar' ? 'Paraste a tiempo y ya no duele.' : 'Un mes con la pelota de goma, y ya no duele.'} La doctora te da el alta con una condición fome: quince minutos de elástico al día, para siempre. O cambiamos el revés, para que la muñeca trabaje menos.`,
    salidas: [
      { t: 'Quince minutos, todos los días', da: { sube: { reves: 2 }, energia: -6, quita: 'muneca', borra: 'hilo-muneca' }, dice: 'Fome y para siempre. Así se hacen los reveses que duran.' },
      { t: 'Cambiemos el golpe: más slice', da: { sube: { slice: 3 }, estado: ['obrareves', 4], quita: 'muneca', borra: 'hilo-muneca' }, dice: 'Vas a pegar menos y molestar más. Hay carreras enteras hechas con eso.' },
    ] },
  { id: 'muneca-4', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `Hoy pegaste un revés sin cerrar los ojos, el primero desde la operación. ${m.dato.hice === 'tarde' ? 'Nos demoramos en decidir, pero el tendón quedó firme.' : 'El tendón quedó firme.'} Y mirando tanto desde afuera, aprendiste. ¿Volvemos de a poco o de una?`,
    salidas: [
      { t: 'De a poco', da: { sube: { reves: 3, mente: 2 }, estado: ['dudas', 3], borra: 'hilo-muneca' }, dice: 'Unos partidos con cuidado, y después te vas a olvidar de que existe.' },
      { t: 'De una. Ya esperé harto', da: { sube: { reves: 3, mente: 2 }, estado: ['fresco', 5], borra: 'hilo-muneca' }, dice: 'Tienes las piernas de estreno. Aprovéchalas.', azar: { p: 0.25, da: { sube: { reves: 1, mente: 2 }, estado: ['muneca', 6], borra: 'hilo-muneca' }, dice: 'Te apuraste una semana. El dolor volvió de visita, pero esta vez se va.', avisa: '1 de cada 4: el dolor vuelve unos partidos' } },
    ] },
  { id: 'muneca-5', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `${m.dato.hice === 'reposo' ? 'El mes no alcanzó: ayer no pudiste abrir un frasco. Hiciste todo bien, pero el tendón venía muy abierto desde el pinchazo.' : 'Ayer no pudiste abrir un frasco. No voy a repetir lo que te dije del vendaje, porque los dos nos acordamos.'} ¿Qué hacemos con esa muñeca?`,
    salidas: [
      { t: 'Me opero, y volvemos', da: (m) => ({ lesion: ['Operación de muñeca', 10], plata: -vale(m, 2.5, 30000), conf: { entrenador: 6 }, vuelve: { carta: 'muneca-4', entre: [11, 13], dato: { hice: 'tarde' } } }), dice: (m) => (m.dato.hice === 'reposo' ? 'Entras el jueves. Diez semanas, y esta vez se arregla de verdad.' : 'No me sirve tener razón. Me sirve que vuelvas.') },
      { t: 'Aprendo a jugar sin ese golpe', da: { sube: { slice: 2 }, estado: ['muneca', 12], borra: 'hilo-muneca' }, dice: 'Inventaste un revés raro, cortado, medio feo. A los otros les carga. Perfecto.' },
    ] },
];

/** Alguien amable que termina pidiendo un game. Se denuncia o se calla; aceptar no existe. */
const DINERO: Carta[] = [
  { id: 'dinero-1', de: 'desconocido', firma: 'Un tal Esteban', cuando: 'semana', una: true, peso: 3, si: (m) => m.va >= 12 && m.puesto > 100 && !!m.ultimo && m.ultimo.hace <= 4 && cabe(m),
    texto: (m) => `Te vi en ${con(m.ultimo!.torneo)}. Juegas lindo y viajas apretado, se nota. Yo ayudo a jugadores: un hotel, un pasaje, sin papeles. ¿Nos tomamos un café y te cuento?`,
    salidas: [
      { t: 'Un café no compromete a nada', da: { plata: 0.6, energia: -4, marca: 'hilo-dinero', vuelve: { carta: 'dinero-2', entre: [3, 5], dato: { hice: 'cafe' } } }, dice: 'Preguntó harto y contó poco. El hotel de esta semana ya está pagado.' },
      { t: 'No acepto plata de extraños', da: { conf: { entrenador: 5 }, animo: -3, marca: 'hilo-dinero', vuelve: { carta: 'dinero-2', entre: [5, 8], dato: { hice: 'no' } } }, dice: 'Te respeto. Guarda mi número igual, uno nunca sabe.' },
    ] },
  { id: 'dinero-2', de: 'desconocido', firma: 'Un tal Esteban', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `${m.dato.hice === 'cafe' ? '¿Dormiste bien en el hotel? Ahora un favor chico.' : 'Sé lo que cuesta viajar.'} El martes pierde el segundo game. Uno solo, el partido lo ganas igual. Son ${m.us(4)} y nadie se entera.`,
    salidas: [
      { t: 'Guardo todo y lo denuncio', da: (m) => ({ energia: -8, estado: ['maldormido', 2], conf: { entrenador: 6 }, vuelve: { carta: 'dinero-3', entre: [7, 11], dato: { ...m.dato, como: 'aviso' } } }), dice: 'Tres horas declarando y una semana sin teléfono. Te dicen que hiciste bien. Esa noche igual duermes mal.' },
      { t: 'Lo bloqueo y no digo nada', da: (m) => ({ animo: 4, borra: 'hilo-dinero', vuelve: { carta: 'dinero-4', entre: [20, 28], dato: { ...m.dato } } }), dice: 'El teléfono queda callado. Te quedas pensando si también había que avisar.' },
    ] },
  { id: 'dinero-3', de: 'desconocido', firma: 'Unidad de Integridad', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.como === 'aviso' ? 'Cerramos el caso con sus capturas. El mismo mensaje les llegó a otros once, y casi ninguno avisó.' : 'Su caso queda cerrado con la multa mínima.'} El jueves hay treinta juveniles en una sala, y a ellos también les van a escribir. ¿Iría a contarles?`,
    salidas: [
      { t: 'Voy, con nombre y apellido', da: { sube: { mente: 2 }, energia: -8, estado: ['presion', 2], borra: 'hilo-dinero' }, dice: 'Nadie miró el teléfono en una hora. Con juveniles eso no pasa nunca.' },
      { t: 'Prefiero que no salga mi nombre', da: { sube: { mente: 1 }, animo: 5, borra: 'hilo-dinero' }, dice: (m) => (m.dato.como === 'aviso' ? 'Así será. Gracias por avisar a tiempo.' : 'Se entiende. El caso queda cerrado igual.') },
    ] },
  { id: 'dinero-4', de: 'desconocido', firma: 'Unidad de Integridad', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `Revisamos el teléfono de un tal Esteban y aparece usted. Le dijo que no, y eso está bien. Pero ${m.dato.hice === 'cafe' ? 'hay un hotel pagado por él y usted no avisó' : 'usted no avisó'}, y eso también es falta. ¿Qué pasó?`,
    salidas: [
      { t: 'Cuento todo, aunque sea tarde', da: (m) => ({ plata: m.dato.hice === 'cafe' ? -2 : -1.2, casa: true, marca: 'hilo-dinero', vuelve: { carta: 'dinero-3', entre: [5, 8], dato: { ...m.dato, como: 'tarde' } } }), dice: 'Hay multa y una semana sin competir. Contar tarde es mejor que no contar. Le avisaremos.' },
      { t: 'Contesto solo lo que preguntan', da: { conf: { hinchas: -10 }, estado: ['dudas', 6] }, dice: 'Por ahora no hay multa y el caso sigue abierto. La noticia salió igual, sin su versión.' },
    ] },
];

/** La marca paga por cambiar de raqueta. */
const MARCO: Carta[] = [
  { id: 'marco-1', de: 'agente', cuando: 'semana', una: true, peso: 3, si: (m) => m.puesto <= 350 && m.va >= 12 && !m.lesion && cabe(m, ['muneca', 'obra']),
    texto: (m) => `${m.contratos.find((x) => RAQUETAS.includes(x)) ?? 'Una marca'} lanza raqueta nueva y te quiere en la foto. Paga ${m.us(3)}. La condición: jugar con ella desde el lunes. Y tú a la tuya le hablas, te he visto.`,
    salidas: [
      { t: 'Firmo y juego con la nueva', da: { plata: 3, estado: ['raquetanueva', 6], conf: { agente: 8 }, marca: 'hilo-marco', vuelve: { carta: 'marco-2', entre: [3, 5] } }, dice: 'Te llegan ocho esta tarde. Dales cariño: esta foto paga la gira.' },
      { t: 'Firmo, y pinto la vieja de nueva', da: { plata: 3, conf: { agente: -4 }, marca: 'hilo-marco', vuelve: { carta: 'marco-4', entre: [8, 13] } }, dice: 'Yo no escuché nada. Y ojalá nadie cuente las cuerdas.' },
      { t: 'Me quedo con la mía', da: { conf: { agente: -8 }, estado: ['confianza', 3], vuelve: { carta: 'marco-3', entre: [11, 16], dato: { hice: 'mia' } } }, dice: 'Es tu mano. Les digo que no, con dolor de mi alma.' },
    ] },
  { id: 'marco-2', de: 'agente', cuando: 'semana', citada: true,
    texto: 'Una cámara te pilló retando a la raqueta nueva. La marca lo vio y está nerviosa. Todavía puedes devolverla, pero piden la plata entera. ¿Qué les digo?',
    salidas: [
      { t: 'Que me den tiempo. Ya la domino', da: { estado: ['raquetanueva', 5], xp: 3, conf: { agente: 6 }, vuelve: { carta: 'marco-3', entre: [5, 8], dato: { hice: 'firme' } } }, dice: 'Eso les mando. Y tú rétala sin cámaras.' },
      { t: 'Que vengan a buscarla', da: { plata: -3, quita: 'raquetanueva', estado: ['confianza', 6], conf: { agente: -6 }, borra: 'hilo-marco' }, dice: 'Plata devuelta. Te vi abrazar la vieja en el pasillo.' },
    ] },
  { id: 'marco-3', de: 'agente', cuando: 'semana', citada: true,
    texto: (m) => (m.dato.hice === 'mia' ? '¿La raqueta que no quisiste? El que firmó en tu lugar ya la devolvió. Ahora la marca quiere vender la tuya, la de siempre, con tu nombre. O te la ajustan gramo a gramo, sin fotos. Las dos no.' : 'Ya no miras las cuerdas: le tomaste la mano. La marca quiere sacar un modelo con tu nombre. O, si prefieres, la ajustan gramo a gramo a tu gusto. Las dos cosas no.'),
    salidas: [
      { t: 'Con mi nombre', da: (m) => (m.dato.hice === 'mia' ? { plata: 2, fama: 0.04, energia: -5, conf: { agente: 6 } } : { plata: 3, fama: 0.06, sube: { derecha: 1 }, conf: { agente: 6 }, quita: 'raquetanueva', borra: 'hilo-marco' }), dice: 'Hay niños que van a dormir con tu nombre al lado de la almohada.' },
      { t: 'Ajustada a mi mano', da: (m) => (m.dato.hice === 'mia' ? { sube: { derecha: 1 }, conf: { agente: -4 } } : { sube: { derecha: 2, reves: 1 }, conf: { agente: -5 }, quita: 'raquetanueva', borra: 'hilo-marco' }), dice: 'Tres gramos aquí, dos allá. Ya no es la del catálogo, es la tuya.' },
    ] },
  { id: 'marco-4', de: 'agente', cuando: 'semana', citada: true,
    texto: 'Un fotógrafo contó las cuerdas. Tu raqueta nueva es la vieja con pintura, y está en todos lados. La marca me llamó cuatro veces. ¿Qué les digo?',
    salidas: [
      { t: 'La verdad: que soy mañoso', da: { plata: -1.5, conf: { hinchas: 8 }, estado: ['confianza', 3], borra: 'hilo-marco' }, dice: 'Se rieron hasta ellos. Igual descontaron la mitad.' },
      { t: 'Que desde hoy juego con la nueva', da: { estado: ['raquetanueva', 6], conf: { agente: 6 }, vuelve: { carta: 'marco-3', entre: [7, 10], dato: { hice: 'firme' } } }, dice: 'Te creyeron. Ahora hay que hacerlo de verdad.' },
      { t: 'Que es un modelo de prueba', da: { conf: { agente: -4 }, animo: 5, borra: 'hilo-marco' }, dice: 'Se lo tragaron. No me hagas esto de nuevo.', azar: { p: 0.4, da: { plata: -3.5, fama: -0.06, conf: { hinchas: -8 }, borra: 'hilo-marco' }, dice: 'El fotógrafo tenía tres fotos más. Salió carísimo.', avisa: '2 de cada 5: hay más fotos y pagas el doble' } },
    ] },
];

/** El nino que recoge pelotas y crece contigo. Tiene 14 al empezar y 16 al terminar. No ocupa lugar entre las historias abiertas: espera meses entre carta y carta. */
const BENJA: Carta[] = [
  { id: 'benja-1', de: 'nino', firma: 'Benja', cuando: 'semana', una: true, peso: 3, si: (m) => m.va >= 3,
    texto: (m) => `Hola, soy Benja, tengo 14 y recojo pelotas en el club. Cuando grande quiero tener tu ${m.fuerte}. ¿Me enseñas? Yo recojo todas las pelotas. Soy rápido.`,
    salidas: [
      { t: 'Ven mañana, y trae agua', da: (m) => ({ energia: -5, animo: 3, conf: { hinchas: 6 }, vuelve: { carta: 'benja-2', entre: [14, 22], dato: { golpe: m.fuerte, hice: 'ensene' } } }), dice: '¡YA! Voy a llegar una hora antes. O dos.' },
      { t: 'No alcanzo. Te dejo una raqueta', da: (m) => ({ plata: -vale(m, 0.3, 220), conf: { hinchas: 5 }, vuelve: { carta: 'benja-2', entre: [14, 22], dato: { golpe: m.fuerte, hice: 'raqueta' } } }), dice: '¿Es la tuya de verdad? No le voy a cambiar ni el grip.' },
      { t: 'Ando apurado. Otro día', da: (m) => ({ xp: 3, vuelve: { carta: 'benja-2', entre: [14, 22], dato: { golpe: m.fuerte, hice: 'nada' } } }), dice: 'No importa. Yo vengo todos los días.' },
    ] },
  { id: 'benja-2', de: 'nino', firma: 'Benja', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.hice === 'ensene' ? `Practico tu ${m.dato.golpe} contra la pared todos los días. La vecina ya reclamó.` : m.dato.hice === 'raqueta' ? 'Juego con la raqueta que me dejaste. Me queda grande y da lo mismo.' : `Soy Benja, el de las pelotas. Andabas apurado, así que copié tu ${m.dato.golpe} mirando.`} Juego mi primer regional y estoy muerto de susto. ¿Qué hago si me tiembla la mano?`,
    salidas: [
      { t: 'Yo también tiemblo. Respira y saca', da: (m) => ({ estado: ['mente', 3], vuelve: { carta: 'benja-3', entre: [28, 36], dato: { ...m.dato, dije: 'tiemblo' } } }), dice: '¿TÚ tiemblas? Entonces igual puedo.' },
      { t: 'Voy a verte jugar', da: (m) => ({ energia: -8, animo: 5, conf: { hinchas: 9 }, vuelve: { carta: 'benja-3', entre: [28, 36], dato: { ...m.dato, dije: 'fui' } } }), dice: 'Perdí en la segunda ronda, pero todos me preguntaron si te conocía. Les dije que un poco.' },
      { t: 'No tiembles. Yo no tiemblo', da: (m) => ({ estado: ['confianza', 3], conf: { hinchas: -4 }, vuelve: { carta: 'benja-3', entre: [28, 36], dato: { ...m.dato, dije: 'duro' } } }), dice: 'Ah. Voy a tratar de no temblar.' },
    ] },
  { id: 'benja-3', de: 'nino', firma: 'Benja', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.dije === 'fui' ? 'Todavía guardo la entrada del día que fuiste a verme.' : m.dato.dije === 'tiemblo' ? 'Todavía tiemblo, pero respiro y saco, como me dijiste.' : 'Te hice caso: ahora tiemblo para adentro, donde nadie ve.'} Ya nadie me gana en el club y me aceptó una academia, lejos y cara. ¿Tú qué harías?`,
    salidas: [
      { t: 'Anda. Yo pago el primer año', da: (m) => ({ plata: -vale(m, 2.5, 45000), conf: { hinchas: 8 }, vuelve: { carta: 'benja-4', entre: [34, 44], dato: { golpe: m.dato.golpe, fue: 'beca' } } }), dice: 'No sé qué decir. Mi mamá está llorando en la cocina. Te manda un queque.' },
      { t: 'Quédate y termina el colegio', da: (m) => ({ animo: -3, conf: { hinchas: 4 }, vuelve: { carta: 'benja-4', entre: [34, 44], dato: { golpe: m.dato.golpe, fue: 'colegio' } } }), dice: 'Eso mismo dijo mi abuelo. Pero entreno igual, ¿ah?' },
      { t: 'Ven a pegarle conmigo los lunes', da: (m) => ({ energia: -12, xp: 4, conf: { hinchas: 5 }, vuelve: { carta: 'benja-4', entre: [34, 44], dato: { golpe: m.dato.golpe, fue: 'lunes' } } }), dice: '¿Todos los lunes? Odiaba los lunes hasta hoy.' },
    ] },
  { id: 'benja-4', de: 'nino', firma: 'Benja, 16 años', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `${m.dato.fue === 'beca' ? 'Volví de la academia con algo:' : m.dato.fue === 'colegio' ? 'Pasé de curso y no dejé de entrenar:' : 'Fueron los lunes contigo:'} gané mi primer punto del ranking. Tengo la semana libre. ¿Peloteamos? Te aviso que tu ${m.dato.golpe} ahora también es ${mio(m.dato.golpe)}, y le hice un arreglo.`,
    salidas: [
      { t: 'Muéstrame ese arreglo', da: (m) => ({ sube: sube(m.dato.golpe, m.dato.fue === 'colegio' ? 2 : 3), energia: -5, conf: { hinchas: 5 } }), dice: '¿Ves? Es lo mismo tuyo, pero un poquito antes. Ahora te toca copiarme a mí.' },
      { t: 'Juguemos en serio, sin regalos', da: (m) => ({ sube: { resto: m.dato.fue === 'colegio' ? 2 : 3 }, animo: 6, energia: -10 }), dice: (m) => (m.puesto <= 100 ? 'Te saqué tres games. TRES. Hoy no duermo.' : 'Te gané un set. UN SET. Hoy no duermo.') },
    ] },
];

/** A tu entrenador lo llaman de otro equipo. Solo con entrenador contratado, y siempre el mismo. */
const OFERTA: Carta[] = [
  { id: 'oferta-1', de: 'entrenador', cuando: 'semana', una: true, peso: 3, si: (m) => !!m.equipo.entrenador && m.va >= 26 && m.puesto <= 500 && cabe(m, ['obra', 'pozo', 'muneca']),
    texto: 'Prefiero que lo sepas por mí y no por el camarín: me llamaron de otro equipo. Pagan el triple. No he dicho que sí. Quería verte la cara primero.',
    salidas: [
      { t: 'Te subo el sueldo. Quédate', da: (m) => ({ plata: -2, conf: { entrenador: 8 }, marca: 'hilo-oferta', vuelve: { carta: 'oferta-2', entre: [5, 8], dato: { hice: 'pague', quien: profe(m) } } }), dice: 'No lo dije por eso. Pero gracias, la plata también habla.' },
      { t: 'No tengo más plata. Te necesito', da: (m) => ({ animo: -4, conf: { entrenador: 5 }, marca: 'hilo-oferta', vuelve: { carta: 'oferta-2', entre: [4, 6], dato: { hice: 'dije', quien: profe(m) } } }), dice: 'Eso no me lo había dicho nadie. Déjame pensarlo.' },
      { t: 'Haz lo que te convenga', da: (m) => ({ animo: 3, conf: { entrenador: -9 }, marca: 'hilo-oferta', vuelve: { carta: 'oferta-2', entre: [3, 5], dato: { hice: 'frio', quien: profe(m) } } }), dice: 'Ya. Me quedó clarito.' },
    ] },
  { id: 'oferta-2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => m.equipo.entrenador === m.dato.quien,
    texto: (m) => `Volvieron a llamar. ${m.dato.hice === 'pague' ? 'Me subiste el sueldo y no me quiero ir por la ventana, así que te lo digo.' : m.dato.hice === 'dije' ? 'Les conté que me necesitabas y preguntaron: ¿y ganan algo?' : 'La otra vez me dijiste que hiciera lo que me convenga. Todavía no firmo.'} Dame una razón para quedarme.`,
    salidas: [
      { t: 'Una semifinal juntos. Prometido', da: (m) => ({ conf: { entrenador: 5 }, estado: ['presion', 3], promete: { id: 'oferta', a: 'entrenador', texto: `Llegar a una semifinal ${m.puesto <= 10 ? 'de las grandes' : 'de lo que sea'} para que tu entrenador se quede`, reto: { tipo: 'ronda', falta: 2, ...(m.puesto <= 10 ? { grande: true } : {}) }, semanas: 14, bien: { conf: { entrenador: 8 }, vuelve: { carta: 'oferta-4', entre: [1, 2], dato: { quien: profe(m) } } }, mal: { conf: { entrenador: -5 }, vuelve: { carta: 'oferta-5', entre: [1, 2], dato: { quien: profe(m) } } }, diceBien: 'Ahí está la semifinal. Tengo que hacer una llamada.', diceMal: 'Se pasó el plazo y no llegamos. Tenemos que conversar.' } }), dice: 'Catorce semanas. Les digo que esperen sentados.' },
      { t: 'Anda a probar. Aquí te espero', da: (m) => ({ conf: { entrenador: 6 }, estado: ['dudas', 4], vuelve: { carta: 'oferta-3', entre: [5, 6], dato: { quien: profe(m) } } }), dice: 'Cinco semanas. Te dejo todo anotado, hasta lo que nunca me preguntas.' },
    ] },
  { id: 'oferta-3', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => m.equipo.entrenador === m.dato.quien && !m.lesion,
    texto: 'Volví. Cinco semanas viendo cómo trabaja alguien de los de arriba. Hace tres cosas distintas, y las tres las puedes hacer tú. Las traje en este cuaderno. El viernes tengo que contestar.',
    salidas: [
      { t: 'Abre el cuaderno', da: (m) => ({ sube: sube(m.flojo, 2), energia: -8, conf: { entrenador: 6 }, borra: 'hilo-oferta' }), dice: (m) => `Página uno: tu ${m.flojo}. A la cancha. Yo al viernes ya le contesté que no.` },
      { t: 'Acepta. Te lo ganaste', da: { sube: { mente: 2 }, animo: -8, conf: { entrenador: 10 }, borra: 'hilo-oferta' }, dice: 'Te sigo armando la semana por teléfono. Pero los partidos, desde ahora, los piensas tú.' },
    ] },
  { id: 'oferta-4', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => m.equipo.entrenador === m.dato.quien && !m.lesion,
    texto: 'Les dije que no. En esa semifinal me vi de pie, gritando como si fuera mi primer torneo. Eso no lo pagan ellos. Ya, a lo nuestro: ¿qué trabajamos ahora?',
    salidas: [
      { t: 'Lo que peor hago', da: (m) => ({ sube: sube(m.flojo, 3), energia: -8, borra: 'hilo-oferta' }), dice: (m) => `Tu ${m.flojo}, entonces. No va a ser lindo de ver.` },
      { t: 'Lo que mejor hago', da: (m) => ({ sube: sube(m.fuerte, 2), estado: ['confianza', 3], borra: 'hilo-oferta' }), dice: (m) => `Tu ${m.fuerte}. Que la vean venir y no puedan hacer nada.` },
    ] },
  { id: 'oferta-5', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => m.equipo.entrenador === m.dato.quien,
    texto: 'No llegamos a la semifinal. No te culpo: yo también estaba ahí. El viernes firmo con ellos, salvo que me digas algo que me haga cambiar de idea.',
    salidas: [
      { t: 'Te pago lo mismo que ellos', da: (m) => ({ plata: -3, sube: sube(m.flojo, 2), conf: { entrenador: 8 }, borra: 'hilo-oferta' }), dice: 'Eres terco y yo también. Nos vemos el lunes a las siete.' },
      { t: 'Firma. Y gracias por todo', da: { sube: { mente: 2 }, animo: -10, conf: { entrenador: 5 }, borra: 'hilo-oferta' }, dice: 'Firmo, pero puse una condición: tus semanas las sigo armando yo, por teléfono.' },
    ] },
];

/** Un torneo te cambia la vida, y el telefono. */
const FAMA: Carta[] = [
  { id: 'fama-1', de: 'agente', cuando: 'semana', una: true, peso: 12, si: (m) => { const u = m.ultimo; return !!u && u.hace <= 2 && m.puesto > 8 && (u.cat === 'slam' || u.cat === 'mil' ? u.falta <= 1 : (u.cat === 'quinientos' || u.cat === 'doscientos') && u.falta === 0 && u.gane) && cabe(m, [], 3, 0); },
    texto: (m) => `¿Viste tu teléfono? Cuarenta mil seguidores desde ${con(m.ultimo!.torneo)}. Te quieren un matinal, una bebida y una revista, y los tres esta semana. Hay que decidir ya, que esto se enfría.`,
    salidas: [
      { t: 'Digo que sí a todo', da: { plata: 3, fama: 0.08, energia: -15, conf: { entrenador: -8, agente: 7 }, marca: 'hilo-fama', vuelve: { carta: 'fama-2', entre: [2, 4], dato: { hice: 'todo' } } }, dice: 'Te paso a buscar a las seis. De la mañana, sí.' },
      { t: 'Una sola, y vuelvo a entrenar', da: { plata: 1, xp: 4, conf: { agente: -5 }, marca: 'hilo-fama', vuelve: { carta: 'fama-2', entre: [2, 4], dato: { hice: 'una' } } }, dice: 'La bebida, entonces. Dos horas y te devuelvo a la cancha.' },
      { t: 'Apago el teléfono diez días', da: { estado: ['fresco', 5], conf: { agente: -8 }, marca: 'hilo-fama', vuelve: { carta: 'fama-2', entre: [2, 4], dato: { hice: 'nada' } } }, dice: 'Les voy a decir que estás entrenando. Siempre suena bien.' },
    ] },
  { id: 'fama-2', de: 'amigo', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.hice === 'nada' ? 'Como apagaste el teléfono, te mando esto con tu mamá.' : 'Te vi en la tele tomando bebida. Salías peinado.'} El sábado hacemos asado en mi casa, los de siempre. ¿Vienes, o ahora hay que pedirte hora?`,
    salidas: [
      { t: 'Voy, y llevo el carbón', da: { animo: 6, energia: -5, conf: { amigo: 12, agente: -5 }, vuelve: { carta: 'fama-3', entre: [2, 5], dato: { hice: 'asado' } } }, dice: 'Eso. Y ven despeinado, que si no, no entras.' },
      { t: 'El sábado tengo grabación', da: { plata: 1.5, conf: { amigo: -12, agente: 5 }, vuelve: { carta: 'fama-3', entre: [2, 5], dato: { hice: 'grabacion' } } }, dice: 'Bueno, famoso. Te guardo un pedazo en el congelador.' },
    ] },
  { id: 'fama-3', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: (m) => (m.racha < 0 ? `Perdiste, y ${m.dato.hice === 'grabacion' ? 'al tiro dieron tu comercial de la bebida. En los comentarios se rieron' : 'el mismo matinal que te aplaudía preguntó si se te subieron los humos'}. El papá apagó la tele y se fue al patio. ¿Estás bien?` : 'Hay un señor en la puerta con una foto tuya, y no es el primero esta semana. El papá ya no sale a regar. Tú ganas y nosotros cerramos las cortinas. ¿Qué hacemos?'),
    salidas: [
      { t: 'Contesto en la cancha', si: (m) => m.racha < 0, da: (m) => ({ estado: ['presion', 2], conf: { casa: 5 }, promete: { id: 'fama', a: 'hinchas', texto: 'Ganar 4 partidos en 8 semanas, para que hablen de tenis', reto: { tipo: 'ganar', n: 4 }, semanas: 8, bien: { conf: { hinchas: 10 }, fama: 0.05, xp: 5 }, mal: { conf: { hinchas: -6 }, estado: ['dudas', 2] }, diceBien: 'Cuatro triunfos y el matinal cambió de tema. Tu gente no.', diceMal: 'Pasaron las ocho semanas y siguen hablando de todo, menos de tenis.' }, vuelve: { carta: 'fama-4', entre: [9, 12], dato: { ...m.dato, dije: 'cancha' } } }), dice: 'Eso esperaba oír. Le voy a decir al papá que prenda la tele de nuevo.' },
      { t: 'Les pago una reja y un citófono', si: (m) => m.racha >= 0, da: (m) => ({ plata: -vale(m, 0.8, 5000), conf: { casa: 8 }, vuelve: { carta: 'fama-4', entre: [7, 10], dato: { ...m.dato, dije: 'reja' } } }), dice: 'Quedó linda. El papá salió a regar y saludó al señor por el citófono.' },
      { t: 'Me salgo de las redes un mes', da: (m) => ({ animo: 7, fama: -0.04, conf: { hinchas: -6 }, vuelve: { carta: 'fama-4', entre: [7, 10], dato: { ...m.dato, dije: 'redes' } } }), dice: 'Bien. Si pasa algo importante te lo cuento yo, por carta.' },
    ] },
  { id: 'fama-4', de: 'agente', cuando: 'semana', citada: true,
    texto: (m) => `Pasó la ola. ${m.dato.dije === 'redes' ? 'Volviste a las redes y' : 'De los cuarenta mil'} quedaron doce mil, y esos te escriben también cuando pierdes. La bebida ofrece contrato largo: tu cara en cada paradero. ¿Firmamos?`,
    salidas: [
      { t: 'Firmo. Que pague la gira', da: { plata: 4, fama: 0.06, estado: ['presion', 5], conf: { agente: 6 }, borra: 'hilo-fama' }, dice: 'Vas a esperar la micro al lado de tu propia cara. Suerte con eso.' },
      { t: 'No. Quiero andar tranquilo', da: { sube: { mente: 2 }, conf: { agente: -8 }, borra: 'hilo-fama' }, dice: 'Es la primera vez que rompo un contrato y me quedo contenta.' },
    ] },
];

/** Tu hermana se casa, y justo hay torneo. */
const BODA: Carta[] = [
  { id: 'boda-1', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, peso: 3, si: (m) => m.va >= 18 && m.sem <= 36 && cabe(m),
    texto: '¡Me caso! En dos meses, un sábado, en el patio de la casa. No quiero regalo, quiero que estés. Pero contéstame ahora, sin vueltas: ¿vas a venir o vas a estar jugando?',
    salidas: [
      { t: 'Voy, pase lo que pase', da: { conf: { casa: 12 }, marca: 'hilo-boda', vuelve: { carta: 'boda-2', entre: [7, 9], dato: { dije: 'voy' } } }, dice: 'Lo anoté con fecha y hora. Si no llegas, bailo con tu foto.' },
      { t: 'Depende del calendario', da: { conf: { casa: -6 }, xp: 3, marca: 'hilo-boda', vuelve: { carta: 'boda-2', entre: [7, 9], dato: { dije: 'depende' } } }, dice: 'Sabía que ibas a decir eso. Te guardo la silla igual.' },
      { t: 'Te pago la fiesta, y ahí vemos', da: (m) => ({ plata: -vale(m, 1.5, 15000), conf: { casa: 8 }, animo: 5, marca: 'hilo-boda', vuelve: { carta: 'boda-2', entre: [7, 9], dato: { dije: 'pague' } } }), dice: 'La fiesta te la acepto. Pero la torta no baila vals.' },
    ] },
  { id: 'boda-2', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `Es este sábado${m.torneo.entras ? `, justo la semana ${de(con(m.torneo.nombre))}` : ', y sé que hay torneo'}. ${m.dato.dije === 'voy' ? 'Tu silla está al lado de la mamá. Me dijiste que venías pasara lo que pasara.' : m.dato.dije === 'pague' ? 'La fiesta quedó preciosa. Falta el que la pagó.' : 'La mamá puso tu silla igual y no deja que nadie la mueva.'}`,
    salidas: [
      { t: 'Dejo el torneo y voy', da: { casa: true, conf: { casa: 15 }, animo: 8, vuelve: { carta: 'boda-3', entre: [9, 14], dato: { hice: 'fui' } } }, dice: '¡Llegaste! La mamá lloró antes que yo, y eso que la novia era yo.' },
      { t: 'Juego, y llego al vals', da: (m) => ({ energia: -12, plata: -vale(m, 0.6, 2500), estado: ['maldormido', 2], conf: { casa: 8 }, vuelve: { carta: 'boda-3', entre: [9, 14], dato: { hice: 'vals' } } }), dice: 'Llegaste con cara de avión y bailaste con los ojos cerrados. Valió.' },
      { t: 'No puedo. Te mando un video', da: (m) => ({ conf: { casa: m.dato.dije === 'voy' ? -18 : m.dato.dije === 'pague' ? -6 : -10 }, estado: ['fresco', 3], vuelve: { carta: 'boda-3', entre: [9, 14], dato: { hice: 'video' } } }), dice: 'Lo pusimos en la pantalla grande. El papá le contestaba al video.' },
    ] },
  { id: 'boda-3', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: (m) => `Llegaron las fotos del matrimonio. ${m.dato.hice === 'fui' ? 'Sales en todas, hasta en la del perro.' : m.dato.hice === 'vals' ? 'En la del vals estás durmiendo de pie. Es mi favorita.' : 'En una está tu cara en la pantalla y la silla vacía. Ya se me pasó.'} Y hay noticia: vas a ser tío. ¿Serías el padrino?`,
    salidas: [
      { t: 'Padrino, y de los presentes', da: { conf: { casa: 12 }, energia: -8, borra: 'hilo-boda', vuelve: { carta: 'boda-4', entre: [26, 32], dato: { soy: 'padrino' } } }, dice: 'Listo, padrino. Los controles son los martes. Ven a uno, aunque sea.' },
      { t: 'Tío sí. Padrino no alcanzo', da: { conf: { casa: -5 }, xp: 5, borra: 'hilo-boda', vuelve: { carta: 'boda-4', entre: [26, 32], dato: { soy: 'tio' } } }, dice: 'Gracias por no mentirme. Tío con regalos, entonces. Caros.' },
    ] },
  { id: 'boda-4', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `Nació. Tres kilos cuatrocientos, y grita más que tú en el tercer set. De segundo nombre lleva el tuyo. ${m.dato.soy === 'padrino' ? 'Padrino, tu ahijado te espera.' : 'Tío, aquí te esperamos.'} ¿Vienes esta semana o te mando fotos?`,
    salidas: [
      { t: 'Voy a conocerlo', da: { casa: true, sube: { mente: 2 }, conf: { casa: 8 } }, dice: 'Te agarró el dedo y no lo soltó en una hora. Ya tienes hincha.' },
      { t: 'Esta semana juego por él', da: { sube: { mente: 1 }, estado: ['confianza', 6], conf: { casa: -6 } }, dice: 'Lo sentamos frente a la tele. Se durmió en el segundo punto, con tu camiseta puesta.' },
    ] },
];

/** El veterano que se retira y te deja algo. */
const RAMIRO: Carta[] = [
  { id: 'ramiro-1', de: 'desconocido', firma: 'Ramiro Vidaurre', cuando: 'llegada', una: true, peso: 6, si: (m) => m.edad <= 30 && m.va >= 8 && !!m.juegas && cabe(m),
    texto: 'Ramiro Vidaurre, 39 años, último de la lista. Me retiro en unos meses y no tengo con quién calentar. ¿Me prestas una hora? Pago con historias.',
    salidas: [
      { t: 'Una hora, y las historias', da: (m) => ({ energia: -6, xp: 5, marca: 'hilo-ramiro', vuelve: { carta: 'ramiro-2', entre: [4, 7], dato: { hice: 'si', donde: sede(m.juegas ?? m.torneo) } } }), dice: 'Pegas más fuerte que yo. Pero te adiviné tres tiros antes de que los pensaras.' },
      { t: 'Hoy descanso. Otro día', da: (m) => ({ estado: ['fresco', 2], marca: 'hilo-ramiro', vuelve: { carta: 'ramiro-2', entre: [5, 8], dato: { hice: 'no', donde: sede(m.juegas ?? m.torneo) } } }), dice: 'Haces bien. A tu edad yo no descansaba nunca, y mírame la rodilla.' },
    ] },
  { id: 'ramiro-2', de: 'desconocido', firma: 'Ramiro Vidaurre', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `${m.dato.hice === 'si' ? `Desde lo ${de(m.dato.donde)} que me duele la rodilla, y valió la pena.` : `Nos debemos una hora desde ${m.dato.donde}.`} Me queda cuerda para enseñarte una sola cosa. Elige: el slice que me dio de comer, o la dejada que me dio las risas.`,
    salidas: [
      { t: 'El slice', da: { energia: -8, estado: ['slice', 4], vuelve: { carta: 'ramiro-3', entre: [5, 8], dato: { golpe: 'slice' } } }, dice: 'Por debajo, como quien corta pan. Otra. Otra. Esa.' },
      { t: 'La dejada', da: { energia: -8, estado: ['toque', 4], vuelve: { carta: 'ramiro-3', entre: [5, 8], dato: { golpe: 'toque' } } }, dice: 'No la empujes. Mira para el fondo y ponla corta. Que corran ellos.' },
    ] },
  { id: 'ramiro-3', de: 'desconocido', firma: 'Ramiro Vidaurre', cuando: 'semana', citada: true, si: (m) => !m.lesion && m.torneo.cat !== 'finales',
    texto: (m) => (m.torneo.entras ? `Esta semana juego mi último partido, en ${con(m.torneo.nombre)}. La rodilla dice que no y yo digo que sí. No te pido nada raro: solo ver a alguien conocido en la tribuna.` : `Me dieron una invitación para ${con(m.torneo.nombre)}, la última de mi vida. La rodilla dice que no, y me acordé de ti. ¿La juego cojeando o te la paso?`),
    salidas: [
      { t: 'Juega tú. Yo voy a la tribuna', da: (m) => ({ animo: 7, energia: -6, conf: { hinchas: 5 }, vuelve: { carta: 'ramiro-4', entre: [4, 7], dato: { ...m.dato, fue: 'tribuna' } } }), dice: 'Perdí feo y me aplaudieron de pie. Partiste tú, te vi.' },
      { t: 'Pásamela. La juego por los dos', si: (m) => !m.torneo.entras, da: (m) => ({ invita: true, estado: ['presion', 2], vuelve: { carta: 'ramiro-4', entre: [4, 7], dato: { ...m.dato, fue: 'invitacion' } } }), dice: 'Ya hablé con ellos: estás en el cuadro. Gana uno, uno solo, y duermo tranquilo.' },
      { t: 'No llego. Tengo que entrenar', si: (m) => m.torneo.entras, da: (m) => ({ xp: 5, animo: -4, vuelve: { carta: 'ramiro-4', entre: [4, 7], dato: { ...m.dato, fue: 'no' } } }), dice: 'Tranquilo. Yo tampoco fui al último partido de nadie.' },
    ] },
  { id: 'ramiro-4', de: 'desconocido', firma: 'Ramiro Vidaurre', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.fue === 'tribuna' ? 'Todavía me duelen las manos de tanto saludar.' : m.dato.fue === 'invitacion' ? 'Vi tu partido, el que era mío. No me arrepiento.' : 'Me retiré un martes y nadie se dio cuenta hasta el miércoles.'} Te dejé una caja en el club: mi libreta, veinte años de rivales anotados. ¿La quieres?`,
    salidas: [
      { t: 'Me la aprendo entera', da: { sube: { resto: 2, mente: 1 }, energia: -8, borra: 'hilo-ramiro' }, dice: 'Página doce: con miedo, todos sacan al mismo lado. Todos.' },
      { t: 'Mejor ven tú, con libreta y todo', da: (m) => ({ plata: -vale(m, 2, 20000), sube: { [m.dato.golpe === 'toque' ? 'toque' : 'slice']: 3 }, borra: 'hilo-ramiro' }), dice: 'Me tinca. Unas semanas, y el asiento de la ventana es mío.' },
    ] },
];

/** Perder y perder, hasta volver a la muralla. */
const POZO: Carta[] = [
  { id: 'pozo-1', de: 'entrenador', cuando: 'semana', una: true, peso: 12, si: (m) => m.racha <= -4 && !m.lesion && cabe(m, ['obra', 'oferta', 'muneca'], 3, 0),
    texto: (m) => `${-m.racha} derrotas seguidas. No es tu ${m.flojo} ni la mala suerte: estás jugando apurado por salir de esto. ¿Seguimos viajando o paramos y volvemos a la muralla?`,
    salidas: [
      { t: 'Paro. Volvamos a la muralla', da: { casa: true, energia: 8, marca: 'hilo-pozo', vuelve: { carta: 'pozo-2', entre: [1, 2] } }, dice: 'Trae las zapatillas viejas. Y deja el teléfono en la casa.' },
      { t: 'Bajemos a torneos más chicos', si: (m) => m.puesto <= 320, da: { conf: { hinchas: -5, entrenador: 5 }, marca: 'hilo-pozo', promete: { id: 'pozo', a: 'entrenador', texto: 'Ganar 4 partidos en 8 semanas, donde sea', reto: { tipo: 'ganar', n: 4 }, semanas: 8, bien: { animo: 8, conf: { entrenador: 6 }, xp: 4 }, mal: { animo: -4 }, diceBien: 'Cuatro triunfos. Chicos o grandes, el cuerpo no distingue.', diceMal: 'No fueron cuatro. Fueron los que fueron, y seguimos.' }, vuelve: { carta: 'pozo-3', entre: [4, 6], dato: { hice: 'bajar' } } }, dice: 'Menos cámaras y más partidos. Allá todos te van a querer ganar, eso sí.' },
      { t: 'Sigo. Esto se corta jugando', da: { estado: ['dudas', 3], xp: 4, marca: 'hilo-pozo', vuelve: { carta: 'pozo-3', entre: [3, 5], dato: { hice: 'seguir' } } }, dice: 'Puede ser. Hay malas rachas que se acaban solas. No todas.' },
    ] },
  { id: 'pozo-2', de: 'entrenador', firma: 'Don Lalo', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: '¿Te acuerdas de esta muralla? De chico le pegabas hasta que se iba la luz, y te ibas cantando. Hoy no hay técnica: cien pelotas sin fallar. Si fallas, partes de uno.',
    salidas: [
      { t: 'Cien. Y después otras cien', da: { energia: -8, estado: ['fondo', 6], vuelve: { carta: 'pozo-4', entre: [2, 4], dato: { hice: 'cien' } } }, dice: 'A la tercera llegaste a cien. Ibas cantando de nuevo, no digas que no.' },
      { t: 'Mejor juguemos por la bebida', da: (m) => ({ plata: -vale(m, 0.2, 6), animo: 7, vuelve: { carta: 'pozo-4', entre: [2, 4], dato: { hice: 'bebida' } } }), dice: 'Te gané con puras dejadas y setenta y un años. Paga.' },
    ] },
  { id: 'pozo-3', de: 'organizador', cuando: 'despues', citada: true, si: (m) => !!m.ultimo && !m.ultimo.gane,
    texto: (m) => `${m.dato.hice === 'bajar' ? 'Bajaste a los torneos chicos a buscar tu juego, y hoy, en el camarín, reventaste una raqueta contra la banca.' : 'Hoy, en el camarín, reventaste una raqueta contra la banca, y sonó hasta en el estacionamiento.'} El niño que recoge pelotas juntó los pedazos y me preguntó si se arregla. ¿Qué le digo?`,
    salidas: [
      { t: 'Que sí. Voy y la pegamos', da: { energia: -6, conf: { hinchas: 9 }, vuelve: { carta: 'pozo-4', entre: [2, 4], dato: { hice: 'pegada' } } }, dice: 'Estuvieron una tarde entera con pegamento. Quedó horrible, y el niño no la suelta.' },
      { t: 'Que no, y que no fue culpa de ella', da: { estado: ['mente', 5], animo: -4, vuelve: { carta: 'pozo-4', entre: [2, 4], dato: { hice: 'culpa' } } }, dice: 'Se lo dije tal cual. Te miró un rato largo y después te guardó las pelotas.' },
    ] },
  { id: 'pozo-4', de: 'entrenador', cuando: 'despues', citada: true, si: (m) => !!m.ultimo,
    texto: (m) => `${m.ultimo!.gane ? 'Ganaste, y vi algo mejor: fallaste una fácil y te reíste.' : 'Perdiste, pero hoy no jugaste apurado. Eso vuelve primero; lo otro viene detrás.'} ${m.dato.hice === 'cien' ? 'Eso es pura muralla.' : m.dato.hice === 'bebida' ? 'Eso es muralla, y la bebida que pagaste.' : m.dato.hice === 'pegada' ? 'Debe ser esa raqueta con pegamento.' : 'Desde la raqueta rota que no te oigo gritar.'} ¿Con qué te quedas de estas semanas?`,
    salidas: [
      { t: 'Con cien pelotas todos los días', da: { sube: { fondo: 2, derecha: 1 }, energia: -8, borra: 'hilo-pozo' }, dice: 'Si no hay muralla, el costado de un hotel sirve igual. Pregunta antes.' },
      { t: 'Con que perder no es el fin', da: { sube: { mente: 2 }, animo: 5, borra: 'hilo-pozo' }, dice: 'Guárdate esa. Hay gente con veinte títulos que todavía no la aprende.' },
    ] },
];

/** Tu papa vende el auto para pagarte la gira. Parte el primer ano, cuando todavia se viaja contando las monedas, o mas tarde si de verdad falta plata. */
const AUTO: Carta[] = [
  { id: 'auto-1', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, peso: 4, si: (m) => (m.pobre || (m.plata < 12000 && m.va <= 45)) && m.puesto > 150 && m.edad <= 27 && m.va >= 4 && cabe(m),
    texto: (m) => `Vendí el auto. No pongas esa cara: gastaba más en bencina que tú en zapatillas. Te deposité ${m.us(4)}, con eso viajas unas semanas. Juega tranquilo.`,
    salidas: [
      { t: 'Gracias, papá. Te lo devuelvo', da: { plata: 4, estado: ['presion', 6], marca: 'hilo-auto', vuelve: { carta: 'auto-2', entre: [12, 17], dato: { hice: 'acepte' } } }, dice: 'No me devuelvas nada. Con una entrada para verte en una cancha grande me doy por pagado.' },
      { t: 'Deshaz la venta. Yo doy clases', da: { plata: 1.5, energia: -12, conf: { casa: 10 }, marca: 'hilo-auto', vuelve: { carta: 'auto-2', entre: [12, 17], dato: { hice: 'no' } } }, dice: 'Saliste cabeza dura, igual que tu mamá. Listo, lo recupero.' },
    ] },
  { id: 'auto-2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: (m) => `Esto queda entre tú y yo. ${m.dato.hice === 'acepte' ? 'Desde que vendió el auto,' : 'El auto se murió y'} tu papá toma dos micros para llegar a la pega. Sale a las cinco y media, de noche. Dice que le gusta caminar. No le gusta caminar.`,
    salidas: [
      { t: 'Le compro uno, al tiro', si: (m) => !m.pobre, da: (m) => ({ plata: -vale(m, 3, 28000), conf: { casa: 15 }, animo: 7, vuelve: { carta: 'auto-3', entre: [5, 9], dato: { hice: 'auto' } } }), dice: 'Salió tres veces a mirarlo por la ventana. Dice que hace ruido. Está feliz.' },
      { t: 'Le mando algo todos los meses', da: (m) => ({ plata: -vale(m, 1, 6000), conf: { casa: 6 }, vuelve: { carta: 'auto-3', entre: [9, 13], dato: { hice: 'cuotas' } } }), dice: 'Lo va a guardar en un sobre, tú lo conoces. Gracias, hijo.' },
      { t: 'Cuando gane algo grande', da: { conf: { casa: -6 }, xp: 3, vuelve: { carta: 'auto-3', entre: [9, 13], dato: { hice: 'despues' } } }, dice: 'Bueno. Abrígate tú también.' },
    ] },
  { id: 'auto-3', de: 'casa', firma: 'Tu papá', cuando: 'llegada', citada: true, si: (m) => !!m.juegas,
    texto: (m) => `${m.dato.hice === 'auto' ? 'Dejé el auto nuevo en el terminal, con candado.' : m.dato.hice === 'cuotas' ? 'Con lo que me mandaste junté para el pasaje.' : 'Pedí tres días en la pega y me vine en bus.'} Estoy en la puerta dos y no me dejan entrar con el termo. ¿Puedes hablar con alguien?`,
    salidas: [
      { t: 'Que pase, con termo y todo', da: { sube: { mente: 1 }, estado: ['confianza', 5], conf: { casa: 6 }, borra: 'hilo-auto' }, dice: 'Estoy en la última fila. No mires para acá, que me pongo nervioso.' },
      { t: 'Siéntenlo en mi palco', da: { sube: { mente: 2 }, estado: ['presion', 3], conf: { casa: 12 }, borra: 'hilo-auto' }, dice: 'Me saludó hasta el alcalde. Tú gana, que yo aquí no sé dónde poner las manos.' },
    ] },
];

/** Para el que ya paso los 33: la pregunta que hacen todos. */
const ULTIMA: Carta[] = [
  { id: 'ultima-1', de: 'agente', cuando: 'semana', una: true, peso: 5, si: (m) => m.edad >= 33 && m.va >= 4 && cabe(m),
    texto: 'Esta semana me preguntaron tres veces cuándo te retiras. Una fue mi mamá. Hay que tener una respuesta, y conviene que sea la tuya. ¿Qué digo?',
    salidas: [
      { t: 'Que esta es la última vuelta', da: { conf: { hinchas: 12 }, fama: 0.06, estado: ['presion', 5], marca: 'hilo-ultima', vuelve: { carta: 'ultima-2', entre: [5, 8], dato: { dije: 'ultima' } } }, dice: 'Ya. Dame un minuto. Después te armo la gira más linda que has tenido.' },
      { t: 'Que juego mientras gane', da: { fama: 0.03, marca: 'hilo-ultima', promete: { id: 'ultima', a: 'hinchas', texto: 'Ganar 5 partidos en 10 semanas, y que sigan preguntando', reto: { tipo: 'ganar', n: 5 }, semanas: 10, bien: { animo: 7, conf: { hinchas: 8 }, xp: 5 }, mal: { estado: ['dudas', 3], conf: { hinchas: -4 } }, diceBien: 'Cinco triunfos. Esta semana nadie preguntó cuándo te retiras.', diceMal: 'No llegaste a cinco. La pregunta va a volver, y con micrófono.' }, vuelve: { carta: 'ultima-2', entre: [5, 8], dato: { dije: 'gane' } } }, dice: 'Eso es titular. Ahora hay que ganar.' },
      { t: 'Que mejor hablemos de tenis', da: { animo: 6, conf: { hinchas: -5 }, marca: 'hilo-ultima', vuelve: { carta: 'ultima-2', entre: [5, 8], dato: { dije: 'nada' } } }, dice: 'Se los digo más bonito.' },
    ] },
  { id: 'ultima-2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `${m.dato.dije === 'ultima' ? 'Si es la última vuelta, hay que llegar enteros.' : m.dato.dije === 'gane' ? 'Dijiste que juegas mientras ganes. Entonces hay que elegir.' : 'A la prensa no le contestes, pero a mí sí.'} El cuerpo te cobra con intereses. ¿Menos horas y más cabeza, o entrenas como a los veinte y cruzamos los dedos?`,
    salidas: [
      { t: 'Menos horas, más cabeza', da: (m) => ({ estado: ['fresco', 6], xp: -4, vuelve: { carta: 'ultima-3', entre: [5, 9], dato: { ...m.dato } } }), dice: 'Nos vamos a aburrir un poco y a llegar enteros a los domingos.' },
      { t: 'Como a los veinte', da: (m) => ({ xp: 9, energia: -10, vuelve: { carta: 'ultima-3', entre: [5, 9], dato: { ...m.dato } } }), dice: 'Los cabros de la cancha dos no lo podían creer. Yo tampoco.', azar: { p: 0.2, da: (m) => ({ xp: 5, lesion: ['Contractura en la espalda', 2], vuelve: { carta: 'ultima-3', entre: [6, 10], dato: { ...m.dato } } }), dice: 'La espalda se acordó de tu edad antes que tú. Dos semanas.', avisa: '1 de cada 5: dos semanas parado por la espalda' } },
    ] },
  { id: 'ultima-3', de: 'organizador', cuando: 'llegada', citada: true, si: (m) => !!m.juegas,
    texto: (m) => `${m.dato.dije === 'ultima' ? 'Supe que esta es tu última vuelta.' : 'Nadie sabe hasta cuándo juegas, así que no me arriesgo.'} Antes de tu partido queremos homenajearte: un video, una placa y la gente de pie. Cinco minutos. ¿Te tinca o te carga?`,
    salidas: [
      { t: 'Me carga, pero vamos', da: (m) => ({ conf: { hinchas: 12 }, animo: 6, estado: ['dudas', 2], vuelve: { carta: 'ultima-4', entre: [8, 13], dato: { ...m.dato, hice: 'homenaje' } } }), dice: 'Nadie se sentó en tres minutos. Ni los que recogen pelotas.' },
      { t: 'Nada de placas. Vengo a jugar', da: (m) => ({ estado: ['mente', 5], conf: { hinchas: -5 }, vuelve: { carta: 'ultima-4', entre: [8, 13], dato: { ...m.dato, hice: 'jugar' } } }), dice: 'Entendido. Guardo el video para otro año. Uno nunca sabe.' },
    ] },
  { id: 'ultima-4', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: (m) => `${m.dato.hice === 'homenaje' ? 'Puse la placa al lado de la tele. Y encontré tu primera raqueta: mango pelado y tres cuerdas.' : 'Encontré tu primera raqueta detrás del refrigerador. Mango pelado y tres cuerdas.'} No la boté. Dime a mí, que no soy la prensa: ¿cuánto te queda?`,
    salidas: [
      { t: 'Una temporada más', da: { sube: { toque: 2, saque: 1 }, energia: -5, borra: 'hilo-ultima' }, dice: (m) => (m.dato.dije === 'ultima' ? 'Lo mismo le dijiste a todo el mundo. Te guardo comida.' : 'Una más, entonces. Te guardo comida.') },
      { t: 'Hasta que deje de gustarme', da: { sube: { mente: 2 }, animo: 6, borra: 'hilo-ultima' }, dice: 'Eso decías a los ocho, cuando no querías entrar a comer.' },
    ] },
];

export const HISTORIAS: Carta[] = [...OBRA, ...PIEZA, ...MUNECA, ...DINERO, ...MARCO, ...BENJA, ...OFERTA, ...FAMA, ...BODA, ...RAMIRO, ...POZO, ...AUTO, ...ULTIMA];
