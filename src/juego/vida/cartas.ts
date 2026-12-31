import { CALENDARIO } from '../calendario';
import { distancia, zonaDe } from '../plata';
import { ESTADOS } from './estados';
import { gira, vale } from './prensa';
import type { Carta, Cita, Mundo } from './tipos';

/** Los torneos chicos y algunos grandes llevan articulo: "en el Challenger de Temuco", "en Roma". */
const el = (t: string) => (/^(Challenger|Futuro) |Open$/.test(t) ? `el ${t}` : /^Finales/.test(t) ? `las ${t}` : t), del = (t: string) => `de ${el(t)}`.replace(/^de el /, 'del ');
const chico = (t?: Pick<Cita, 'cat'>) => t?.cat === 'challenger' || t?.cat === 'futuro', ciudad = (t: Cita) => (chico(t) || t.cat === 'slam' || t.cat === 'finales' || t.nombre.includes("'") ? t.lugar : t.nombre), min = (s: string) => s[0].toLowerCase() + s.slice(1);
const ya = (m: Mundo) => m.va > 0, sano = (m: Mundo) => m.va > 0 && !m.lesion;
/** Paises donde sobran buenos: ahi la seleccion no llama al 400. */
const MUCHOS = ['USA', 'FRA', 'ARG', 'ESP', 'ITA', 'AUS', 'GBR', 'GER', 'RUS', 'SRB', 'CZE'];
/** Si una carta queda abierta y el torneo o el partido ya paso, igual hay algo que nombrar. */
const aqui = (m: Mundo): Cita => m.juegas ?? m.torneo, otro = (m: Mundo) => m.contra?.apellido ?? 'tu rival', delMundo = (m: Mundo) => (m.contra ? `, ${m.contra.puesto} del mundo` : '');
/** El proximo escalon del ranking que vale la pena prometer. */
const escalon = (p: number) => [1, 3, 5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 400, 600, 800, 1100].filter((x) => x <= p * 0.72).at(-1) ?? 1;
/** Tu apellido como lo escribe el diario del barrio. */
const mal = (a: string) => { const [x, y] = [['v', 'b'], ['b', 'v'], ['z', 's'], ['s', 'z'], ['ll', 'y'], ['n', 'nn'], ['r', 'rr'], ['l', 'll'], ['t', 'tt']].find(([q]) => a.indexOf(q, 1) > 0) ?? ['', '']; return x ? a[0] + a.slice(1).replace(x, y) : `${a}h`; };

/* gira: las cartas que vuelven no se dicen dos veces igual. En una carta todas las frases llevan la misma cantidad, para que la respuesta calce con lo que se pregunto. */
/** Las primeras semanas de la vida, y una sola vez: la carrera parte jugando y la gente habla despues. Una partida guardada de antes no vuelve a empezar. El campeon retirado, que parte otra vez de 18, tiene su propia entrada. */
const parte = (m: Mundo) => m.va < 4 && m.ganados + m.perdidos < 8 && !m.hizo('inicio'), nuevo = (m: Mundo) => parte(m) && !m.hizo('leyenda');

const PARTIDA: Carta[] = [
  { id: 'inicio-cero', de: 'entrenador', cuando: 'semana', una: true, peso: 20, si: (m) => nuevo(m) && m.puesto > 400,
    texto: (m) => `Ya, ${m.nombre}. Tienes una raqueta, un bolso y mi teléfono, que a veces agarra señal. Antes de seguir, dime la firme: ¿para qué te metes en esto?`,
    salidas: [
      { t: 'Para ganarles a todos', da: { xp: 5, vuelve: { carta: 'inicio2', entre: [42, 50], dato: { dije: 'ganarles a todos' } } }, dice: 'Así me gusta. Después no me reclames cuando te llame a las siete de la mañana.' },
      { t: 'Para vivir del tenis', da: { plata: 1.6, vuelve: { carta: 'inicio2', entre: [42, 50], dato: { dije: 'vivir del tenis' } } }, dice: 'Sensato. Te conseguí unas clases sueltas para juntar los primeros pasajes.' },
      { t: 'Para no quedarme con la duda', da: { animo: 10, conf: { casa: 6 }, vuelve: { carta: 'inicio2', entre: [42, 50], dato: { dije: 'no quedarte con la duda' } } }, dice: 'Esa es la mejor razón. Los que vienen por eso duran más.' },
    ] },
  { id: 'inicio2', de: 'entrenador', cuando: 'semana', citada: true,
    texto: (m) => `Hace un año te pregunté para qué hacías esto. Dijiste que para ${m.dato.dije}. ${m.puesto > 2000 ? 'El ranking todavía no se entera' : `Hoy estás ${m.puesto}`}. ¿Sigue siendo por eso?`,
    salidas: [
      { t: 'Por lo mismo, y con más ganas', da: { animo: 8, estado: ['confianza', 3] }, dice: 'Anotado. No te lo pregunto más: con esa respuesta me alcanza para varios años.' },
      { t: 'Ahora quiero más', si: (m) => m.puesto > 3, da: (m) => ({ promete: { id: 'quiero-mas', a: 'entrenador', texto: `Llegar a los ${escalon(m.puesto)} primeros`, reto: { tipo: 'puesto', n: escalon(m.puesto) }, semanas: 40, bien: { conf: { entrenador: 14 }, xp: 8 }, mal: { conf: { entrenador: -5 } }, diceBien: 'Dijiste que querías más y lo hiciste. Compré torta. Ya me la comí, pero la compré.', diceMal: 'No llegaste, pero lo dijiste en voz alta. Eso ya es más que la mayoría.' } }), dice: (m) => `Entonces lo escribo en la pared del club: los ${escalon(m.puesto)} primeros. Con plumón, para que no se borre.` },
      { t: 'Porque no sé hacer otra cosa', da: { conf: { entrenador: 9 }, animo: 5 }, dice: 'Yo tampoco. Llevo cuarenta años en esto y todavía no aprendo a cocinar.' },
    ] },
  { id: 'inicio-bolso', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, peso: 20, si: (m) => nuevo(m) && m.puesto > 400,
    texto: 'El bolso ya no cierra y queda espacio para una sola cosa. Tu papá dice que otra raqueta, tu hermana que los audífonos y yo que una frazada. ¿Qué va?',
    salidas: [
      { t: 'La frazada, mamá', da: { estado: ['fresco', 5], conf: { casa: 6 }, vuelve: { carta: 'inicio-bolso2', entre: [7, 14], dato: { cosa: 'la frazada' } } }, dice: 'Quedó abajo de todo. El día que falle la calefacción te vas a acordar de mí.' },
      { t: 'La raqueta, como dice el papá', da: { estado: ['confianza', 5], vuelve: { carta: 'inicio-bolso2', entre: [7, 14], dato: { cosa: 'la raqueta del papá' } } }, dice: 'Metió la suya, la vieja. Dice que le dio suerte dos veces. No le preguntes cuáles.' },
      { t: 'Los audífonos', da: { animo: 12, vuelve: { carta: 'inicio-bolso2', entre: [7, 14], dato: { cosa: 'los audífonos' } } }, dice: 'Tu hermana te armó una lista de canciones. La tercera se llama "Para cuando vayas perdiendo".' },
    ] },
  { id: 'inicio-bolso2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: (m) => `Una pregunta corta: ¿has usado ${m.dato.cosa}? Di la verdad, que cuando mientes te quedas callado un segundo.`,
    salidas: [
      { t: 'Todas las semanas', da: { conf: { casa: 9 }, animo: 3 }, dice: 'Te quedaste callado un segundo. Igual me gustó la respuesta.' },
      { t: 'Se me quedó en un hotel', da: { animo: 9, conf: { casa: 3 } }, dice: 'Lo sabía. Ya va el repuesto en camino, con tu nombre escrito, como en el colegio.' },
    ] },
  { id: 'inicio-reja', de: 'entrenador', cuando: 'semana', una: true, peso: 20, si: (m) => nuevo(m) && m.puesto > 100,
    texto: (m) => `Te miré pegarle media hora desde la reja, sin avisarte. Tu ${m.fuerte} ya es de grandes. Tu ${m.flojo} todavía pide permiso. ¿Por dónde partimos?`,
    salidas: [
      { t: 'Por lo bueno, que asuste', da: (m) => ({ estado: [GOLPE(m.fuerte), 7] }), dice: (m) => `Le vamos a sacar tanto brillo a tu ${m.fuerte} que se va a ver desde la calle.` },
      { t: 'Por lo malo, y al tiro', da: (m) => ({ estado: [GOLPE(m.flojo), 7], xp: 3, animo: -5 }), dice: 'Valiente. Traje dos canastos: uno para entrenar y otro para cuando te dé rabia.' },
      { t: 'Por comer algo primero', da: { conf: { entrenador: 9 }, animo: 6 }, dice: 'Nos vamos a llevar bien. Conozco un lugar donde dan pan con tomate y no preguntan por el ranking.' },
    ] },
  { id: 'inicio-lista', de: 'entrenador', cuando: 'semana', una: true, peso: 20, si: (m) => nuevo(m) && m.puesto > 3 && m.puesto <= 400,
    texto: 'Anoté en un papel a los que te ganaron el año pasado. Son varios, y tengo buena letra. ¿Lo pego en la pared o lo boto?',
    salidas: [
      { t: 'A la pared, y los vamos tachando', da: { promete: { id: 'inicio-lista', a: 'entrenador', texto: 'Ganarle a alguien con mejor ranking que tú', reto: { tipo: 'vencer', a: 'mejor' }, semanas: 20, bien: { conf: { entrenador: 8 }, xp: 6, animo: 6 }, mal: { conf: { entrenador: -4 } }, diceBien: 'Tachamos al primero. El lápiz se escuchó en todo el club.', diceMal: 'La lista sigue entera. El papel aguanta, y nosotros también.' } }, dice: 'Quedó al lado del espejo. Así los ves a ellos primero y después te ves tú.' },
      { t: 'Bótalo. Año nuevo', da: { animo: 8, estado: ['mente', 4] }, dice: 'Hice una pelota con el papel y la emboqué de lejos. Buena señal, porque nunca emboco.' },
    ] },
  { id: 'inicio-mania', de: 'entrenador', cuando: 'semana', una: true, peso: 20, si: (m) => nuevo(m) && m.puesto <= 100,
    texto: 'Vi tres veces tu último partido. Cuando estás nervioso haces una cosa, siempre la misma, y los demás ya se dieron cuenta. ¿Te la digo?',
    salidas: [
      { t: 'Dímela', da: { estado: ['mente', 8], xp: 4, animo: -4 }, dice: 'Te tocas la oreja antes del segundo saque. Ahora tócatela cuando estés tranquilo, y que adivinen.' },
      { t: 'No. Después no pienso en otra cosa', da: { animo: 7, conf: { entrenador: 6 } }, dice: 'Tienes razón, olvídalo. Y baja la mano de ahí.' },
    ] },
  { id: 'inicio-leyenda', de: 'entrenador', firma: 'Don Lalo', cuando: 'semana', una: true, peso: 20, si: (m) => parte(m) && m.hizo('leyenda'),
    texto: 'Llevo cuarenta años mirando canchas y a uno solo lo vi pegarle así. Tengo su afiche al lado de la ducha. ¿Te digo a quién te pareces?',
    salidas: [
      { t: 'Dime. Me lo dicen siempre', da: { estado: ['confianza', 6], vuelve: { carta: 'inicio-leyenda2', entre: [26, 40] } }, dice: 'Me lo imaginaba. Puse el afiche al lado tuyo y son iguales, aunque él se peinaba.' },
      { t: 'Mejor no. Quiero ser yo', da: { animo: 9, xp: 3, vuelve: { carta: 'inicio-leyenda2', entre: [26, 40] } }, dice: 'Buena respuesta. El afiche queda ahí, por si un día hay que poner otro al lado.' },
      { t: '¿Y a ese quién le enseñó?', da: { conf: { entrenador: 11 }, estado: ['fondo', 3], energia: -4, vuelve: { carta: 'inicio-leyenda2', entre: [26, 40] } }, dice: 'Un viejo pesado que lo hacía barrer la cancha. Ahí está la escoba.' },
    ] },
  { id: 'inicio-leyenda2', de: 'entrenador', firma: 'Don Lalo', cuando: 'semana', citada: true,
    texto: 'Un niño miró el afiche de la ducha, te miró a ti y me preguntó si ese señor es tu papá. ¿Qué le digo?',
    salidas: [
      { t: 'Que somos de la misma cancha', da: { conf: { hinchas: 7, entrenador: 4 } }, dice: 'Se quedó pensando. Después barrió la cancha sin que se lo pidiera.' },
      { t: 'Que soy yo, pero más joven', da: { animo: 10 }, dice: 'Le dije. Ahora les cuenta a todos que viajas en el tiempo, y cobra una moneda por mostrarte.' },
    ] },
  { id: 'inicio-medio', de: 'entrenador', cuando: 'semana', una: true, peso: 20, si: (m) => nuevo(m) && m.puesto > 100 && m.puesto <= 400,
    texto: (m) => `Estás ${m.puesto}, ${m.nombre}. Cien puestos más arriba se viaja en avión y cien más abajo se viaja en bus. ¿Cómo partimos el año?`,
    salidas: [
      { t: 'Jugándolo todo', da: { xp: 6, energia: -8 }, dice: 'Dale. Duerme en los aviones, porque en tu cama no vas a poder.' },
      { t: 'Con calma, sin romperme', da: { estado: ['fresco', 4] }, dice: 'Con calma se llega lejos. Lo dice mi suegra, que nunca ha llegado a la hora.' },
    ] },
  { id: 'inicio-alto', de: 'entrenador', cuando: 'semana', una: true, peso: 20, si: (m) => nuevo(m) && m.puesto <= 100,
    texto: (m) => `Año nuevo, ${m.nombre}. ${m.puesto === 1 ? 'Eres el 1' : `Estás ${m.puesto}`} del mundo y todos te estudiaron en las vacaciones. ¿Qué les mostramos que no tengan anotado?`,
    salidas: [
      { t: 'Más red, que no me esperen ahí', da: { estado: ['volea', 6] }, dice: 'Me gusta. A la tercera volea van a tener que botar los apuntes.' },
      { t: 'Lo mismo, pero sin apuro', da: { estado: ['mente', 6] }, dice: 'Cabeza fría, entonces. Lo más difícil de anotar es la paciencia.' },
      { t: 'Que corro más que antes', da: { estado: ['piernas', 6], energia: -4 }, dice: 'Entonces mañana a las siete, y trae zapatillas que no quieras mucho.' },
    ] },
];

/** Gente, plata y casa cuando recien se parte. */
const ABAJO: Carta[] = [
  { id: 'panaderia', de: 'agente', cuando: 'semana', una: true, peso: 6, si: (m) => ya(m) && m.puesto > 250 && m.mejor > 200 && !m.contratos.length,
    texto: 'La panadería de tu barrio quiere su nombre en tu manga. Pagan poco, pero cada lunes mandan una bolsa de pan a tu casa. No te rías, es tu primera marca.',
    salidas: [
      { t: 'Acepto: manga y pan', da: { plata: 0.8, conf: { casa: 6 }, vuelve: { carta: 'panaderia2', entre: [14, 26] } }, dice: 'El dueño lloró un poco. Tu mamá también, pero por el pan.' },
      { t: 'Espero una marca grande', da: { fama: 0.06, conf: { agente: 6 } }, dice: 'Te tienes fe, y eso se vende. Muevo tu nombre, pero ten paciencia.' },
    ] },
  { id: 'panaderia2', de: 'agente', cuando: 'semana', citada: true,
    texto: (m) => `Una tienda de celulares quiere tu manga, justo donde va la panadería. Pagan ${m.us(2.5)}. El panadero todavía no sabe nada.`,
    salidas: [
      { t: 'Que entren los celulares', da: { plata: 2.5, conf: { casa: -10, hinchas: -4, agente: 8 } }, dice: 'Firmado. El lunes no llegó pan a tu casa. Tu mamá no ha dicho nada, y eso es peor.' },
      { t: 'La manga es de la panadería', da: { conf: { hinchas: 10, casa: 8 } }, dice: 'El panadero puso tu foto al lado de la caja, arriba de los berlines. Vende más que antes.' },
    ] },
  { id: 'recorte', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, peso: 9, si: (m) => ya(m) && m.puesto > 150 && !!m.ultimo?.gane && m.ultimo.hace <= 3,
    texto: (m) => `¡Saliste en el diario! Pusieron "${mal(m.apellido)}", pero eres tú, se nota en la foto. Compré doce ejemplares. ¿Lo enmarco así o llamo para que lo corrijan?`,
    salidas: [
      { t: 'Enmárcalo así, está perfecto', da: { conf: { casa: 10 }, animo: 4 }, dice: 'Quedó arriba de la tele, al lado de tu diploma de natación.' },
      { t: 'Llama, que aprendan mi nombre', da: { conf: { hinchas: 8 } }, dice: 'Llamó tres veces. Mañana sale la corrección, bien escrita y con la foto de otro.' },
    ] },
  { id: 'prestamo', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, si: (m) => m.va > 45 && m.puesto > 200 && !m.pobre && m.hace('hilo-auto') > 26,
    texto: 'Este mes se juntó todo: la luz, el gas y el diente de tu hermana. ¿Nos puedes devolver algo de lo que pusimos para tus viajes?',
    salidas: [
      { t: 'Al tiro, papá', da: { plata: -1.5, conf: { casa: 14 } }, dice: 'Gracias, de verdad. Tu hermana dice que el diente nuevo lleva tu nombre.' },
      { t: 'El otro mes, te lo juro', da: { conf: { casa: -5 }, vuelve: { carta: 'prestamo2', entre: [4, 7] } }, dice: 'Ya, tranquilo. Algo inventamos por mientras.' },
    ] },
  { id: 'prestamo2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'Pasó el mes. No es por apurarte, pero tu mamá ya vendió la bicicleta estática. Era de colgar ropa, no te preocupes.',
    salidas: [
      { t: 'Te deposito todo hoy', da: { plata: -1.8, conf: { casa: 12 } }, dice: 'Llegó. Tu mamá quiere recomprar la bicicleta, para colgar ropa.' },
      { t: 'Te deposito la mitad', da: { plata: -0.8, animo: -4 }, dice: 'Con eso pasamos el susto. Y tú, ¿estás comiendo bien?' },
      { t: 'Estoy sin plata, papá', si: (m) => m.pobre, da: { conf: { casa: -6 }, animo: -5 }, dice: 'Entonces come tú primero. Nosotros nos arreglamos, siempre nos arreglamos.' },
    ] },
  { id: 'ester', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto > 250,
    texto: (m) => `La señora Ester, la de la esquina, quiere clases contigo. Tiene 78 años, paga por adelantado y dice que ${m.reves === 2 ? 'el revés a dos manos es trampa' : 'a tu revés le falta calle'}.`,
    salidas: [
      { t: 'Los martes son de Ester', da: { plata: 1.2, energia: -5, vuelve: { carta: 'ester2', entre: [8, 16] } }, dice: 'Llegó con visera y una libreta. Te corrigió dos veces y te dio propina.' },
      { t: 'Se la recomiendo a un amigo', da: { conf: { amigo: 10 } }, dice: (m) => `${m.amigo} te debe una. Ester lo hizo correr más que cualquier torneo.` },
    ] },
  { id: 'ester2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Tu alumna Ester llegó a la final del campeonato del barrio, contra su nuera. Pide que vayas a alentar. Es justo a la hora de tu entrenamiento.',
    salidas: [
      { t: 'Voy con cartel y todo', da: { animo: 10, conf: { casa: 6 }, xp: -2 }, dice: 'Ganó 7-5. La nuera pidió la revancha y un vaso de agua, en ese orden.' },
      { t: 'Le mando un consejo y entreno', da: { xp: 4 }, dice: 'Le escribiste "todo al revés de la nuera". Ganó, y dice que eso ya lo tenía claro.' },
    ] },
  { id: 'abuelos', de: 'entrenador', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto > 120,
    texto: 'Las canchas están tomadas por el campeonato de la tercera edad. Nos prestan una si juegas el dobles que les falta. Ojo con don Ramón, que sube a todo.',
    salidas: [
      { t: 'Juego con don Ramón', da: { animo: 9, estado: ['volea', 2], energia: -4, vuelve: { carta: 'abuelos2', entre: [8, 18] } }, dice: 'Perdieron 6-4. Don Ramón dijo que le faltó compañero.' },
      { t: 'Muralla, que no falla', da: { xp: 4 }, dice: 'Dos horas contra la muralla. Sigue invicta desde 1974.' },
    ] },
  { id: 'abuelos2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Don Ramón cumple ochenta y pide un solo regalo: la revancha del dobles, contigo de compañero. Según él, la otra vez te faltó subir. A ti.',
    salidas: [
      { t: 'Revancha, y subo a todo', da: { animo: 11, energia: -5 }, dice: 'Ganaron 6-4. Don Ramón se tiró al suelo a celebrar y hubo que ayudarlo a pararse.' },
      { t: 'Le regalo una raqueta', da: (m) => ({ plata: -vale(m, 0.3, 220), conf: { hinchas: 8 } }), dice: 'La usó con otro compañero. Perdieron, y mandó a decir que fue culpa tuya.' },
    ] },
  { id: 'primer-cheque', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, peso: 9, si: (m) => ya(m) && m.edad <= 24 && m.mejor > 500 && m.ganados > 0 && m.ganados < 9 && !!m.ultimo && m.ultimo.hace <= 4,
    texto: '¡Tu primera plata ganada en una cancha! Tu papá le sacó foto al depósito y la mandó al grupo de la familia. ¿Qué hacemos con ella?',
    salidas: [
      { t: 'Almuerzo para todos, invito yo', da: (m) => ({ plata: -vale(m, 0.7, 450), conf: { casa: 12 }, animo: 5 }), dice: 'Fueron catorce. Tu tío brindó por ti y después pidió otro postre.' },
      { t: 'Derecho a los pasajes', da: { plata: 0.6 }, dice: 'Bien pensado. Tu papá puso un poco más encima. No le digas que te conté.' },
    ] },
  { id: 'clase-sabado', de: 'entrenador', firma: 'Don Lalo', cuando: 'semana', una: true, si: (m) => sano(m) && !m.equipo.entrenador && m.puesto > 60,
    texto: 'Se me trabó la espalda y el sábado tengo veinte niños a las nueve. ¿Me tomas la clase? Pago con almuerzo, y cocina mi señora, no yo.',
    salidas: [
      { t: 'Descansa, yo los tomo', da: { conf: { entrenador: 12 }, energia: -6, vuelve: { carta: 'clase-sabado2', entre: [5, 12] } }, dice: 'Sobreviviste. Un niño preguntó si eras famoso y otro le contestó que no.' },
      { t: 'El sábado duermo, don Lalo', da: { energia: 7, conf: { entrenador: -6 } }, dice: 'Los tomé sentado en una silla. Me hicieron caso por primera vez en la vida.' },
    ] },
  { id: 'clase-sabado2', de: 'entrenador', firma: 'Don Lalo', cuando: 'semana', citada: true, si: (m) => !m.lesion && !m.equipo.entrenador,
    texto: 'Desde que tomaste mi clase del sábado, los veinte niños sacan por debajo de la pierna. Todos. Dicen que se los enseñó "el otro profe".',
    salidas: [
      { t: 'Voy y lo arreglo', da: { conf: { entrenador: 11 }, energia: -6 }, dice: 'Llegaron a la hora y se despidieron con saque normal. Uno, el de la esquina, no.' },
      { t: 'Se estaban riendo, ¿no?', da: { animo: 9, conf: { entrenador: -4 } }, dice: 'Se quedó callado. El sábado siguiente lo pillaron practicándolo solo.' },
    ] },
  { id: 'dedo', de: 'entrenador', firma: 'Don Lalo', cuando: 'semana', una: true, si: (m) => sano(m) && !m.equipo.entrenador && !!m.ultimo,
    texto: 'Aprendí a grabar con el teléfono. Tengo dos horas de partidos tuyos. En la mitad sale mi dedo, pero la otra mitad está bien buena.',
    salidas: [
      { t: 'Las vemos juntos', da: { xp: 4, conf: { entrenador: 8 }, energia: -4 }, dice: 'Entre dedo y dedo apareció algo: llegas tarde a la pelota corta. Eso se arregla.' },
      { t: 'Le pago a alguien que grabe', da: (m) => ({ plata: -vale(m, 0.7, 900), xp: 7, conf: { entrenador: -6 } }), dice: 'El video quedó impecable. Quiere saber si el otro también te lleva sándwich.' },
    ] },
  { id: 'maleta-lalo', de: 'entrenador', firma: 'Don Lalo', cuando: 'semana', una: true, si: (m) => sano(m) && !m.equipo.entrenador && m.va > 12 && m.puesto > 3,
    texto: 'Nunca he salido del país, ¿sabías? Tengo una maleta lista desde 1987, por si me llevaban. No es una indirecta. Bueno, un poco.',
    salidas: [
      { t: 'Vente a la próxima gira', da: (m) => ({ plata: -vale(m, 1.5, 4500), conf: { entrenador: 15 }, estado: ['mente', 4] }), dice: 'Llegó tres horas antes al aeropuerto, de terno. Lloró en la ventana y dijo que era el aire.' },
      { t: 'Te llevo cuando esté más arriba', da: (m) => ({ promete: { id: 'maleta-lalo', a: 'entrenador', texto: `Llevar de viaje a don Lalo al llegar a los ${escalon(m.puesto)}`, reto: { tipo: 'puesto', n: escalon(m.puesto) }, semanas: 40, bien: { plata: -vale(escalon(m.puesto), 1, 4500), conf: { entrenador: 15 }, animo: 12 }, mal: { conf: { entrenador: -5 } }, diceBien: 'Cumpliste. Don Lalo abrió la maleta de 1987 y adentro había una raqueta de madera para ti.', diceMal: 'Don Lalo guardó la maleta otra vez. La ropa, según él, ya volvió a estar de moda.' } }), dice: 'Trato hecho. No hay apuro: la maleta ya esperó harto.' },
    ] },
  { id: 'maquina', de: 'amigo', cuando: 'semana', una: true, si: (m) => ya(m) && !m.equipo.encordador && m.puesto > 120,
    texto: 'Venden una máquina de encordar usada. Te ahorras una fortuna, pero cada noche encuerdas tú. Pesa como una lavadora y suena igual.',
    salidas: [
      { t: 'La compro', da: { plata: -1, vuelve: { carta: 'maquina2', entre: [5, 10] } }, dice: 'Las tres primeras raquetas quedaron cuadradas. La cuarta ya parece raqueta.' },
      { t: 'Prefiero dormir de noche', da: { energia: 5 }, dice: 'La compré yo. Ahora no puedo abrir la puerta de mi pieza.' },
    ] },
  { id: 'maquina2', de: 'amigo', cuando: 'semana', citada: true,
    texto: 'Se corrió la voz de que encuerdas barato con tu máquina. Hay siete raquetas en la puerta de tu pieza y son las once de la noche.',
    salidas: [
      { t: 'Las hago todas', da: { plata: 2.4, energia: -9 }, dice: 'Terminaste a las cuatro. Una llegó sin mango. Dicen que venía así.' },
      { t: 'Te enseño y vamos a medias', da: { plata: 0.8, conf: { amigo: 12 } }, dice: 'Encuerda lento y canta. Pero cobra al tiro, que es lo difícil.' },
      { t: 'La vendo y vuelvo a dormir', da: { plata: 1, energia: 4 }, dice: 'Se la llevó un tipo feliz. Esa noche escuchaste el silencio. Ya casi no te acordabas de cómo era.' },
    ] },
  { id: 'escalas', de: 'amigo', cuando: 'llegada', si: (m) => sano(m) && m.puesto > 100,
    texto: gira('Encontré pasajes de vuelta a mitad de precio. Tres escalas, y una es en una ciudad que no sale en el mapa. ¿Compro dos?', 'Para la vuelta hay un bus que cuesta la cuarta parte del avión. Son diecinueve horas, pero pasan dos películas y dan un alfajor. ¿Compro dos?', 'Hay un vuelo de vuelta baratísimo, a las cuatro de la mañana. Sale de un aeropuerto que queda lejos de todo, también de los aeropuertos. ¿Compro dos?'),
    salidas: [
      { t: 'Compra dos', da: (m) => ({ plata: vale(m, 1.2, 900), energia: -8, conf: { amigo: 5 } }), dice: gira('La ciudad existía. Tenía una pista, una banca y una señora vendiendo sopa muy buena.' , 'Pasaron la misma película dos veces. A la segunda, el bus entero se sabía los diálogos.', 'Llegaron, que es lo importante. En la sala de espera había una gallina suelta y nadie parecía sorprendido.')},
      { t: 'Yo me voy directo', da: (m) => ({ plata: -vale(m, 0.5, 700), energia: 6 }), dice: gira('Llegaste descansado. Él llegó dos días después, con barba de náufrago.' , 'Fue una hora de vuelo. Él llegó al otro día, doblado en tres y contándote el final de la película.', 'Volaste de día y con ventana. Él todavía habla de una gallina.')},
    ] },
];

/** La casa: la mama, el papa y la hermana. */
const CASA: Carta[] = [
  { id: 'cumple-mama', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => sano(m) && m.va > 6,
    texto: (m) => `El sábado cumple años la mamá. ${m.torneo.entras ? `Sí, justo la semana ${del(m.torneo.nombre)}. ` : ''}Dice que no le importa si no vienes. Hoy ya lo dijo siete veces.`,
    salidas: [
      { t: 'Me quedo y llevo la torta', da: { casa: true, conf: { casa: 14 }, animo: 6, vuelve: { carta: 'cumple2', entre: [50, 54], dato: { hice: 'torta' } } }, dice: 'La torta llegó inclinada. Tu mamá la fotografió por el lado bueno.' },
      { t: 'Mando flores y llamo', da: (m) => ({ plata: -vale(m, 0.3, 90), conf: { casa: -8 }, vuelve: { carta: 'cumple2', entre: [50, 54], dato: { hice: 'flores' } } }), dice: 'Las puso al centro de la mesa, justo en tu puesto.' },
    ] },
  { id: 'cumple2', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: (m) => (m.dato.hice === 'flores' ? 'Cumple años la mamá otra vez. Las flores del año pasado las guardó secas. Todavía no sé si es cariño o es un reclamo.' : 'Cumple años la mamá otra vez. Nadie se enfermó con tu torta del año pasado, así que quedaste de pastelero oficial.'),
    salidas: [
      { t: 'Este año voy sí o sí', da: (m) => (m.lesion ? { conf: { casa: 9 }, animo: 6 } : { casa: true, conf: { casa: 14 }, animo: 8 }), dice: 'Te esperaban con plato y todo. El último pedazo se definió en tiebreak.' },
      { t: 'Le pago el viaje y viene ella', da: (m) => ({ plata: -vale(m, 1.5, 4000), conf: { casa: m.lesion ? 12 : 9 }, animo: 3 }), dice: (m) => (m.lesion ? 'Llegó a cuidarte y celebró al lado de tu cama, con gorro de cumpleaños y todo.' : 'Celebró en la tribuna, con gorro de cumpleaños. El juez de silla le cantó un poco.') },
    ] },
  { id: 'cazuela', de: 'casa', firma: 'Tu mamá', cuando: 'semana', cada: 56, si: sano,
    texto: gira('Te guardé cazuela para toda la semana, en once potes con tu nombre. Son dos horas de ida y dos de vuelta, pero te la tengo calentita.', 'Hice la torta de mil hojas. Las conté: son ciento doce, pero saben a mil. Te guardo la mitad hasta el domingo. ¿Vienes?', 'Tu papá pescó por primera vez en su vida. Es una merluza, una sola, pero la cuenta como si fueran veinte. Te guardamos la cola. ¿Vienes?'),
    salidas: [
      { t: 'Voy a buscarla', da: { conf: { casa: 10 }, animo: 6, energia: -5 }, dice: gira('Volviste con la cazuela, dos pares de calcetines y un beso en la frente.' , 'Llegaste a la hora del té y te fuiste a la hora del desayuno. Quedaron cuatro hojas.', 'Dos horas de viaje por una cola de merluza. La historia de la pesca duró más que el viaje.')},
      { t: 'Que la cuide mi papá', da: { xp: 4, conf: { casa: -4 } }, dice: gira('Tu papá la cuidó. Quedan dos potes y él lo niega todo.' , 'Tu papá la cuidó con tenedor. El domingo mandaron dos fotos: el plato vacío y él, durmiendo.', 'Tu papá se la comió contando la historia otra vez. Ahora era un tiburón.')},
    ] },
  { id: 'perro', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: ya,
    texto: 'Apareció un perro en la puerta y no se quiere ir. Se comió tu muñequera, así que ya te conoce. La mamá dice que ni hablar. ¿Se queda?',
    salidas: [
      { t: 'Se queda, obvio', da: { animo: 11, conf: { casa: -5 }, vuelve: { carta: 'perro2', entre: [6, 12] } }, dice: 'Durmió en tu cama. No al lado de tu cama: en tu cama.' },
      { t: 'Busquémosle una casa', da: { conf: { casa: 9 }, animo: -3 }, dice: 'Lo adoptó el vecino. Te ladra cada vez que pierdes.' },
    ] },
  { id: 'perro2', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: 'El perro que recogimos ya tiene nombre: Passing, porque pasa por todos lados. Cuando te vas no come. ¿Vienes, o le pongo tus partidos?',
    salidas: [
      { t: 'Voy a verlo el domingo', da: { animo: 9, conf: { casa: 8 }, energia: -6 }, dice: 'Corrió tanto cuando te vio que se pasó de largo. Le hace honor al nombre.' },
      { t: 'Ponle mis partidos', da: { xp: 3, conf: { hinchas: 5 } }, dice: 'Vio dos horas sin pestañear. En los tiebreaks se tapa el hocico. El video tiene miles de vistas.' },
    ] },
  { id: 'pieza', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto > 120 && m.va > 10,
    texto: 'Tu pieza acá en la casa pasa vacía casi todo el año. ¿La arriendo y vamos a medias? Tus copas quedan en el clóset, tratadas con respeto.',
    salidas: [
      { t: 'Arriéndala, a medias', da: { plata: 1.2, animo: -6, vuelve: { carta: 'pieza2', entre: [6, 12] } }, dice: 'Llegó un estudiante con una planta y una guitarra. Colgó su toalla en tu gancho.' },
      { t: 'Mi pieza no se toca', da: { animo: 6, conf: { casa: -5 } }, dice: 'Cerró la puerta con cuidado. Como en los museos.' },
    ] },
  { id: 'pieza2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: 'El niño que arrienda tu pieza es un amor. Lava los platos y ya me dice "mamá". No es por nada, pero, ¿cuándo vienes tú?',
    salidas: [
      { t: 'Este fin de semana, sin falta', da: { conf: { casa: 13 }, energia: -6 }, dice: 'Lavaste los platos dos veces. El estudiante entendió el mensaje.' },
      { t: 'Que se quede, paga puntual', da: { plata: 1, conf: { casa: -7 } }, dice: 'Le tejió un chaleco. A él.' },
    ] },
  { id: 'bateria', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: ya,
    texto: 'Conocí a tu vecino nuevo, el de la ventana del frente. Se compró una batería y toca de once a una de la noche. Toca mal, pero con harta fe.',
    salidas: [
      { t: 'Le regalo unos audífonos', da: (m) => ({ plata: -vale(m, 0.5, 180) }), dice: 'Los usa feliz. Ahora solo se escucha cuando canta.' },
      { t: 'Aguanto, está recién partiendo', da: { estado: ['maldormido', 2], conf: { hinchas: 5 }, vuelve: { carta: 'bateria2', entre: [10, 20] } }, dice: 'Te dedicó un tema. Dura catorce minutos y sales en el estribillo.' },
      { t: 'Le cambio silencio por clases', da: { energia: -6, animo: 4 }, dice: 'Le pega a la pelota como a la batería: fuerte y a destiempo.' },
    ] },
  { id: 'bateria2', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: 'Tu vecino, el de la batería, da su primer concierto. Es en un garaje, hay doce sillas y te guardó una en primera fila. Va a tocar el tema que te hizo.',
    salidas: [
      { t: 'Voy, con tapones en el bolsillo', da: { animo: 11, estado: ['maldormido', 1] }, dice: 'Tocó bien. En serio. El estribillo con tu nombre lo cantaron los doce.' },
      { t: 'Le mando una raqueta vieja', da: { conf: { hinchas: 8 } }, dice: 'La usó de guitarra en el último tema. Después la rompió, como corresponde.' },
    ] },
  { id: 'limonero', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 60,
    texto: 'El limonero que planté el día de tu primera gira dio limones. Son tres, y uno es bien feo. ¿Te los guardo, o vienes a sacarlos tú?',
    salidas: [
      { t: 'Voy a sacarlos yo', da: { animo: 9, conf: { casa: 8 }, energia: -6 }, dice: 'Los sacaste despacio. El feo resultó ser el más dulce, para lo que es un limón.' },
      { t: 'Haz limonada por mí', da: { conf: { casa: 4 }, xp: 3 }, dice: 'Brindaron por ti en el patio. Tu papá pidió otra, con más azúcar y menos discurso.' },
    ] },
  { id: 'mapa', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 75,
    texto: 'Compré un mapa y pongo un alfiler en cada ciudad donde juegas. Se me acabaron los alfileres y ahora uso los aros de tu mamá. No le digas.',
    salidas: [
      { t: 'Te llevo a la próxima', da: (m) => ({ plata: -vale(m, 1.2, 5000), conf: { casa: 14 }, energia: -5 }), dice: 'Puso él mismo el alfiler, en un mapa chico que traía en la billetera. Después te hizo caminar la ciudad entera.' },
      { t: 'Una postal de cada ciudad', da: { conf: { casa: 8 }, energia: -3, vuelve: { carta: 'mapa2', entre: [10, 20] } }, dice: 'Llegó la primera. La leyó de pie, en la puerta, sin entrar.' },
    ] },
  { id: 'mapa2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'Ya van doce postales tuyas. El cartero las lee antes que yo y me adelanta las noticias. Dice que escribes poco, pero con buena letra.',
    salidas: [
      { t: 'Sigo hasta llenar la pared', da: { conf: { casa: 9 }, animo: 8, energia: -3 }, dice: 'El cartero pidió una para él. Es justo: ha caminado más que todos.' },
      { t: 'Ahora te toca viajar a ti', da: (m) => ({ plata: -vale(m, 1.2, 5000), conf: { casa: 14 } }), dice: 'Desde allá le mandó una postal al cartero.' },
    ] },
  { id: 'copa-rota', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && m.titulos > 0 && m.va > 20,
    texto: 'No te enojes. Estaba limpiando tus copas, sonó el timbre y ahora una viene en dos partes. La pegué. Sobró un pedacito que no sé de dónde es.',
    salidas: [
      { t: 'Déjala así, tiene historia', da: { conf: { casa: 10 } }, dice: 'Es la única por la que todos preguntan. Las otras están celosas.' },
      { t: 'Que la vea un artesano', da: (m) => ({ plata: -vale(m, 0.4, 300), animo: 10 }), dice: 'La dejó perfecta y encontró de dónde era el pedacito: de un florero.' },
    ] },
  { id: 'discurso', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && m.edad >= 19 && m.puesto <= 300 && m.va > 16,
    texto: 'Te piden el discurso para el aniversario de tu colegio. El director es el mismo que te castigaba por llegar tarde. Llegabas tarde por entrenar.',
    salidas: [
      { t: 'Voy, y llego tarde', da: { animo: 11, energia: -4 }, dice: 'Entraste a los diez minutos. El director miró la hora y después se paró a aplaudir.' },
      { t: 'Mando un video corto', da: { conf: { hinchas: 8 } }, dice: 'Lo proyectaron gigante, se te veían hasta las espinillas. Igual lo pidieron dos veces.' },
    ] },
  { id: 'hermana-viaja', de: 'casa', firma: 'Tu hermana', cuando: 'semana', cada: 60, si: (m) => sano(m) && m.va > 4,
    texto: gira('Tengo una semana libre y cero panoramas. ¿Me llevas al próximo torneo? Prometo no opinar de tu juego. O opinar bajito.', 'Renuncié a mi trabajo. O mi trabajo renunció a mí, según a quién le preguntes. Tengo diez días y una maleta. ¿Te sirve una asistente?', 'Saqué la cuenta: he visto todos tus partidos, pero siempre en una pantalla de este porte. ¿Me llevas a ver uno de tamaño real?'),
    salidas: [
      { t: 'Vente conmigo', da: (m) => ({ plata: -vale(m, 0.8, 4000), animo: 10, conf: { casa: 7 } }), dice: gira('Opinó, y fuerte. Lo peor es que en una cosa tenía razón.' , 'Te ordenó las raquetas por color. No encuentras ninguna, pero se ve precioso.', 'Te vio desde la tribuna, de tamaño natural. Dijo que en el teléfono corrías más rápido.')},
      { t: 'Esta vez voy solo', da: { estado: ['mente', 3], conf: { casa: -6 } }, dice: gira('Te mandó una foto del sillón de su casa. Le puso "mi panorama".' , 'Dijo que bueno. A la semana ya tenía otra pega, y ahora es ella la que no tiene tiempo.', 'Se compró una tele enorme. Te mandó la boleta, por si querías sentirte mal.')},
    ] },
  { id: 'techo', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto > 3 && m.puesto <= 900 && m.va > 8,
    texto: 'Mi mamá no te va a contar, así que te cuento yo: el techo de la casa se llueve entero. Anoche durmió al lado de un balde y dijo que era decoración.',
    salidas: [
      { t: 'Arréglenlo, yo pago', da: (m) => ({ plata: -vale(m, 2, 12000), conf: { casa: 15 } }), dice: 'Quedó impecable. Tu mamá guardó el balde, por cariño.' },
      { t: 'Lo pago cuando suba más', da: (m) => ({ conf: { casa: 4 }, promete: { id: 'techo', a: 'casa', texto: `Pagar el techo de la casa al llegar a los ${escalon(m.puesto)}`, reto: { tipo: 'puesto', n: escalon(m.puesto) }, semanas: 36, bien: { plata: -vale(escalon(m.puesto), 1.5, 12000), conf: { casa: 15 }, animo: 12 }, mal: { conf: { casa: -8 } }, diceBien: 'Llegaste, y hay techo nuevo. La primera noche de lluvia te mandaron un audio del puro silencio.', diceMal: 'Tu papá parchó el techo con una lona de cancha. Así aguanta otro invierno, más o menos.' } }), dice: (m) => `Se lo conté. Escribió en el balde: "Los ${escalon(m.puesto)} primeros".` },
    ] },
  { id: 'voz-apagada', de: 'casa', firma: 'Tu mamá', cuando: 'semana', peso: 9, cada: 40, si: (m) => ya(m) && m.animo < 48,
    texto: gira('Te escucho la voz apagada hace días. No tienes que explicarme nada. ¿Vienes un rato a la casa, o voy yo para allá?', 'Anoche soñé contigo y estabas callado. No tienes que contarme nada. Pero veámonos, ¿ya? ¿Vienes tú, o voy yo para allá?', 'Tu papá dice que te deje tranquilo. Yo digo que te llame. Ganamos las dos: yo y yo. ¿Vienes un rato, o voy?'),
    salidas: [
      { t: 'Voy yo para allá', da: (m) => (m.lesion ? { animo: 9, energia: 4 } : { casa: true, animo: 12, energia: 6 }), dice: gira('Dormiste diez horas. Nadie te preguntó por el tenis hasta el postre.' , 'Había sopa, sábanas limpias y nadie con apuro. Al tercer día te escucharon silbar.', 'Dijiste que andabas más o menos y nadie se asustó. Comiste dos platos y dormiste siesta con la tele prendida.')},
      { t: 'Ven tú, mamá', da: (m) => ({ plata: -vale(m, 0.6, 2200), animo: 9, conf: { casa: 6 } }), dice: gira('Llegó con una maleta. La mitad era comida.' , 'Llegó con tres abrigos, por si el frío era por dentro. No preguntó nada y ayudó igual.', 'Caminaron harto y hablaron poco. En la despedida ya eras tú el que hacía los chistes.')},
      { t: 'Cuéntame tú de allá, mejor', da: { animo: 5, conf: { casa: 8 } }, dice: gira('Hablaron una hora del perro, del vecino y del almacén. Cortaste con otra cara.' , 'Te contó de la plaza, de la vecina y de un zapallo gigante. Colgaste más liviano.', 'Te leyó el diario entero por teléfono, con los avisos y todo. A veces eso es lo que falta.')},
    ] },
  { id: 'cabala', de: 'casa', firma: 'Tu hermana', cuando: 'semana', peso: 2.5, cada: 110, si: (m) => ya(m) && m.racha >= 3,
    texto: (m) => `Llevas ${m.racha} partidos ganados con los mismos calcetines. Los encontré parados solos al lado de la lavadora. ¿Se lavan o no se lavan?`,
    salidas: [
      { t: 'No se tocan hasta que pierda', da: { estado: ['confianza', 4], conf: { casa: -6 }, vuelve: { carta: 'cabala2', entre: [1, 2] } }, dice: 'Quedaron en el patio, en una bolsa con tu nombre y una advertencia.' },
      { t: 'Se lavan hoy, con honores', da: { conf: { casa: 8 }, animo: 3 }, dice: 'Salieron blancos. Uno de los dos te mira distinto.' },
    ] },
  { id: 'cabala2', de: 'casa', firma: 'Tu hermana', cuando: 'despues', citada: true, si: (m) => !!m.ultimo && !m.ultimo.gane,
    texto: 'Se acabó la racha y los calcetines siguen en el patio. El vecino preguntó con pena si se nos había muerto alguien. ¿Qué hacemos?',
    salidas: [
      { t: 'Lávalos, merecen otra vida', da: { conf: { casa: 8 } }, dice: 'Tres lavados. Al tercero, la lavadora también quedó limpia.' },
      { t: 'Despídelos como corresponde', da: { animo: 8 }, dice: 'Dijo unas palabras y todo. El perro del vecino aulló en el momento justo.' },
    ] },
  { id: 'primo-cafe', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 150 && !m.pobre,
    texto: 'Tu primo quiere abrir una cafetería con mesa de pimpón. Le falta la mitad de la plata y le sobra entusiasmo. Me pidió que te lo dijera yo.',
    salidas: [
      { t: 'Pongo la mitad', da: (m) => ({ plata: -vale(m, 2, 45000), conf: { casa: 9 }, vuelve: { carta: 'primo-cafe2', entre: [18, 30] } }), dice: 'Tu primo te abrazó por teléfono, si es que eso se puede.' },
      { t: 'Familia y plata, por separado', da: { conf: { casa: -8, agente: 9 } }, dice: 'Valentina aplaudió. En el almuerzo del domingo nadie te pasó la ensalada.' },
    ] },
  { id: 'primo-cafe2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'La cafetería de tu primo va lenta. Quiere poner una pantalla gigante para dar tus partidos. Cuesta, pero dice que con eso se llena.',
    salidas: [
      { t: 'Pongo la pantalla', da: (m) => ({ plata: -vale(m, 1, 6000), vuelve: { carta: 'primo-cafe3', entre: [14, 24] } }), dice: 'La colgaron entre seis. Quedó chueca, así que todos ven tenis con la cabeza ladeada.' },
      { t: 'Hasta aquí llego', da: (m) => ({ plata: vale(m, 0.8, 18000), conf: { casa: -5, agente: 7 } }), dice: 'Te devolvió lo que pudo y te regaló la mesa de pimpón. No cabe en ninguna parte.' },
    ] },
  { id: 'primo-cafe3', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'La cafetería de tu primo se llena cada vez que juegas. Te quiere devolver todo con ganancia, o que sigas de socio y salir en las tazas.',
    salidas: [
      { t: 'Devuélveme y quedamos felices', da: (m) => ({ plata: vale(m, 3, 67500) }), dice: 'Llegó hasta la última moneda. Tu primo anda de terno en la cafetería.' },
      { t: 'Sigo de socio, con taza', da: (m) => ({ plata: vale(m, 0.8, 18000), conf: { hinchas: 11, casa: 6 } }), dice: 'En la taza sales sacando. Si le echas té caliente, la pelota aparece adentro.' },
    ] },
];

/** El cuerpo, el sueno y la cabeza. */
const CUERPO: Carta[] = [
  { id: 'dormido', de: 'entrenador', cuando: 'semana', peso: 4, cada: 40, si: (m) => sano(m) && m.energia < 46,
    texto: gira('Ayer te quedaste dormido elongando. No es broma, te tapé con una toalla y apagué la luz. ¿Qué hacemos con esta semana?', 'Hoy chocaste con el poste de la red y le dijiste "permiso". El poste no se movió, pero yo me preocupé. ¿Qué hacemos con esta semana?', 'Le pusiste azúcar a la ensalada y te la comiste igual. Eso no es hambre, es cansancio. ¿Qué hacemos con esta semana?'),
    salidas: [
      { t: 'La paso en mi cama', da: { casa: true, energia: 12 }, dice: gira('Dormiste, comiste y volviste a dormir. A eso, los que saben le dicen planificar.' , 'Dormiste once horas seguidas. El poste te manda saludos y dice que te ve mejor.', 'Cerraste las cortinas el lunes y las abriste el jueves. Afuera seguía todo igual.')},
      { t: 'Suavecito, pero sigo', da: { xp: 5, estado: ['maldormido', 2] }, dice: gira('Bien. Te dejé la toalla cerca.' , 'Media hora de toque y a la ducha. Al poste, esta vez, le pasaste por el lado.', 'Entrenaste sentado la mitad del tiempo. La silla terminó más cansada que tú.')},
    ] },
  { id: 'escalera', de: 'entrenador', cuando: 'semana', cada: 52, peso: 5, si: (m) => sano(m) && !m.equipo.kine && m.energia < 72 && m.torneosAno > 2 && !!m.ultimo && m.ultimo.hace < 4,
    texto: gira('Te vi bajar la escalera de lado. Así bajan los que tienen la rodilla mala y no quieren contar. ¿Paramos una semana, o la vendamos?', 'Esa rodilla hace un ruido cuando trotas, como de puerta de clóset. ¿Paramos una semana, o la vendamos y hacemos como que no la oímos?', 'Te demoraste diez segundos en elegir con qué pie bajar de la vereda. Esa rodilla está pidiendo algo. ¿Paramos una semana, o la vendamos?'),
    salidas: [
      { t: 'Paremos una semana', da: { casa: true, energia: 9, conf: { entrenador: 5 } }, dice: gira('Tres días después bajaste la escalera corriendo. Te retaron igual.' , 'El clóset quedó en silencio. Entrenaste sentado, tirando pelotas a un tarro. Embocaste cuatro.', 'Una semana de hielo y películas. La rodilla no dio las gracias, pero se le nota.')},
      { t: 'Véndala y vamos', da: { estado: ['rodilla', 2], xp: 4, vuelve: { carta: 'rodilla2', entre: [4, 7] } }, dice: gira('Quedó firme. Con la venda pareces pirata, pero de los que cobran poco.', 'Con la venda ya no suena. O suena más bajito, que no es lo mismo.', 'Quedó apretada como regalo. Esperemos que adentro venga una rodilla buena.'), azar: { p: 0.2, avisa: '1 de cada 5: tres semanas parado', da: { lesion: ['Rodilla inflamada', 3] }, dice: 'En el primer trote se hinchó de verdad. Hay que parar tres semanas. No fue culpa de nadie.' } },
    ] },
  { id: 'como-un-pan', de: 'kine', cuando: 'semana', cada: 52, si: (m) => sano(m) && !!m.equipo.kine && m.energia < 72 && m.torneosAno > 2 && !!m.ultimo && m.ultimo.hace < 4,
    texto: gira('Esa rodilla está como un pan. Con una semana parado queda nueva. Vendada puedes jugar, pero no me pidas que te lo firme.', 'Le puse el oído a tu rodilla y suena como bolsa de papas fritas. Con una semana parado se le pasa. O la vendo y cruzamos los dedos, que también es un método.', 'Tu rodilla y yo tuvimos una conversación larga. Ella quiere una semana libre y yo estoy de su lado, pero el que juega eres tú.'),
    salidas: [
      { t: 'Paro una semana', da: { casa: true, energia: 11 }, dice: gira('Gracias por hacerme caso. Lo voy a enmarcar, porque nadie me va a creer.' , 'Bien pensado. Te guardé la camilla de la ventana, que tiene vista al estacionamiento.', 'La rodilla te manda las gracias. Yo también, que así salgo temprano.')},
      { t: 'Véndame y juego', da: { estado: ['rodilla', 1], conf: { hinchas: 6 }, vuelve: { carta: 'rodilla2', entre: [4, 7] } }, dice: gira('Te hice la venda más linda de mi carrera. Ahora, que sirva.', 'Quedó firme. Si cruje en la mitad del partido, mira feo a la silla, como si hubiera sido ella.', 'Te la dejé como momia chica. Avísame si aprieta. Y sobre todo, avísame si no aprieta.'), azar: { p: 0.14, avisa: '1 de cada 7: tres semanas parado', da: { lesion: ['Rodilla inflamada', 3] }, dice: 'No aguantó ni el calentamiento. Tres semanas de camilla y series de cocina.' } },
    ] },
  { id: 'rodilla2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Hace un mes jugaste con la rodilla vendada y resultó. Ahora la rodilla cree que manda ella. ¿La tratamos en serio?',
    salidas: [
      { t: 'Tratamiento completo', da: (m) => ({ plata: -vale(m, 1.2, 4500), energia: 8, quita: 'rodilla' }), dice: 'Diez sesiones y una máquina que hace cosquillas. Quedó mejor que la otra.' },
      { t: 'Si no duele, no existe', da: { xp: 5 }, dice: 'Entrenaste toda la semana y no dijo nada. Está pensando.', azar: { p: 0.25, avisa: '1 de cada 4: se vuelve a hinchar', da: { estado: ['rodilla', 4] }, dice: 'El jueves dolió. No para tirarte al suelo, pero sí para notarse en la cancha.' } },
    ] },
  { id: 'hombro', de: 'preparador', cuando: 'semana', cada: 60, si: (m) => sano(m) && !!m.equipo.preparador && m.torneosAno > 1,
    texto: gira('Te toco el hombro y suena. Eso pide una semana sin sacar. O sacamos igual y vemos qué pasa, que es como se rompen los hombros.', 'Levanta el brazo. Más arriba. ¿Viste? Ahí está el problema. O le damos una semana sin sacar, o te va a cobrar cada saque.', 'Conté tus saques del mes: cuatro mil. El hombro también los contó. ¿Le damos una semana libre, o seguimos sumando?'),
    salidas: [
      { t: 'Nada de saques: resto y piernas', da: { estado: ['resto', 5], conf: { entrenador: -3 } }, dice: gira('Devolviste trescientos saques ajenos. El hombro te mandó flores.' , 'Una semana completa devolviendo. Ahora los saques de los demás te parecen lentos.', 'El hombro se fue de vacaciones y mandó una postal. Tú, mientras tanto, devolviste todo.')},
      { t: 'Saco igual, lo necesito', da: { xp: 6, estado: ['hombro', 2] }, dice: gira('El saque quedó afinado y el hombro quedó ofendido.' , 'Sacaste dos canastos. El segundo, con cara de estar subiendo un refrigerador por la escalera.', 'Van cuatro mil seiscientos. El saque, impecable. El hombro ya no te saluda.')},
    ] },
  { id: 'tina', de: 'kine', cuando: 'semana', cada: 60, si: (m) => sano(m) && !!m.equipo.kine && m.energia < 85,
    texto: gira('Tina con hielo, ocho minutos. Al segundo minuto vas a ver a tus antepasados. Al octavo vas a correr como ellos.', 'El club no tiene tina, así que llené un basurero grande con hielo. Está limpio, lo lavé yo. Ocho minutos y mañana corres como niño.', 'Conseguí un cuarto de frío: ciento diez bajo cero, tres minutos. Entras con guantes, calcetines y fe. Las tres cosas son obligatorias.'),
    salidas: [
      { t: 'Adentro, sin pensarlo', da: { energia: 11, animo: -5 }, dice: gira('Gritaste en un idioma que no hablas. Las piernas quedaron como nuevas.' , 'Cupiste justo. Una señora quiso botar un vaso, te vio y te pidió perdón.', 'Saliste tieso, helado y feliz. Las pestañas se te descongelaron en el ascensor.')},
      { t: 'Prefiero cenar con el equipo', da: { animo: 8, conf: { entrenador: 5 } }, dice: gira('Se rieron hasta tarde. El hielo quedó para las bebidas.' , 'Comieron, conversaron y se rieron harto. El basurero volvió a su trabajo de siempre.', 'Pidieron caldo para todos, en tu honor. Esa noche nadie pasó frío.')},
    ] },
  { id: 'cerro', de: 'preparador', cuando: 'semana', cada: 56, si: (m) => sano(m) && !!m.equipo.preparador && m.energia > 45,
    texto: gira('Mañana, cerro. Seis de la mañana y con mochila. Arriba hay una vista preciosa, abajo hay un café con sillón. Tú decides cuál.', 'Hoy toca escalera: trescientos doce peldaños hasta el mirador, con mochila. O nos quedamos en el café de la esquina, que tiene silla.', 'Dunas, bien temprano y mochila con arena. Sí, vamos a llevar arena a la arena. Arriba se ve el mar. Abajo hay un café. Tú dirás.'),
    salidas: [
      { t: 'La vista, con mochila', da: { estado: ['fondo', 6], energia: -7 }, dice: gira('La vista era neblina. Pero tus pulmones ya son de otra persona.' , 'Contaste trescientos trece. Vinieron discutiendo todo el camino por el que sobraba.', 'El mar estaba ahí, tal como dijo. Tus piernas llegaron media hora después.')},
      { t: 'El café, y elongamos', da: { energia: 6, animo: 3 }, dice: gira('Elongaste mirando el cerro. También cuenta, un poco.' , 'Elongaste con un cortado en la mano y no cayó ni una gota. Eso es control del cuerpo.', 'El mozo preguntó por qué la mochila venía con arena. Pediste la cuenta.')},
    ] },
  { id: 'sin-pan', de: 'preparador', cuando: 'semana', una: true, si: (m) => sano(m) && !!m.equipo.preparador,
    texto: 'Un mes sin pan. Vas a volar en la cancha. También vas a estar insoportable, pero para eso le pagamos al resto del equipo.',
    salidas: [
      { t: 'Chao, pan', da: { estado: ['piernas', 5], animo: -8, vuelve: { carta: 'sin-pan2', entre: [2, 4] } }, dice: 'Primer día: bien. Segundo día: le hablaste a una marraqueta en una vitrina.' },
      { t: 'El pan se queda', da: { animo: 6, conf: { casa: 5 } }, dice: 'Tu mamá mandó un aplauso y una docena.' },
    ] },
  { id: 'sin-pan2', de: 'preparador', cuando: 'semana', citada: true, si: (m) => !!m.equipo.preparador,
    texto: 'Encontré migas en tu bolso. Muchas. No te estoy retando, te estoy preguntando: ¿sigue en pie lo del mes sin pan?',
    salidas: [
      { t: 'Fue uno solo. Sigo firme', da: { estado: ['piernas', 6], animo: -6 }, dice: 'Terminaste el mes. Flotas en la cancha y sueñas con sándwiches.' },
      { t: 'Se acabó, traje para todos', da: { animo: 11 }, dice: 'Pusiste la bolsa en la mesa. Yo también caí. Con palta.' },
    ] },
  { id: 'sin-telefono', de: 'mental', cuando: 'semana', cada: 60, si: (m) => ya(m) && !!m.equipo.mental,
    texto: gira('Te propongo una semana sin teléfono desde las nueve de la noche. Al principio se siente como que te falta un brazo. Después aparece el otro.', 'Esta semana, desde las nueve, el teléfono duerme en la cocina y tú en tu pieza. Los dos van a estar bien. ¿Hacemos la prueba?', 'Mientras conversábamos miraste el teléfono doce veces. Yo también miré el mío, para ir anotando. ¿Lo apagamos en las noches?'),
    salidas: [
      { t: 'Lo apago a las nueve', da: { estado: ['mente', 5], conf: { hinchas: -5 } }, dice: gira('Leíste un libro entero. Era corto y tenía dibujos, pero era un libro.' , 'La primera noche fuiste cuatro veces a la cocina, "por agua". La quinta dormiste de corrido.', 'Volviste a mirar por la ventana. Hay un gato que pasa todos los días a la misma hora.')},
      { t: 'La gente me espera ahí', da: { conf: { hinchas: 11 }, estado: ['maldormido', 1] }, dice: gira('Contestaste ochenta mensajes. El último era de tu tía, a las dos.' , 'Subiste un video a las dos de la mañana. Lo vieron todos, menos tu almohada.', 'Le contestaste hasta a un señor que vendía lavadoras. Quedó muy agradecido.')},
    ] },
  { id: 'una-cosa', de: 'mental', cuando: 'semana', una: true, si: (m) => ya(m) && !!m.equipo.mental && !!m.ultimo,
    texto: 'Después de cada partido, escribe una cosa que hiciste bien. Una. Aunque te hayan dado una paliza y haya sido amarrarte bien los cordones.',
    salidas: [
      { t: 'La escribo, aunque dé vergüenza', da: { xp: 5, energia: -4, vuelve: { carta: 'una-cosa2', entre: [6, 10] } }, dice: 'Primera anotación: "Llegué a la hora". Se parte por algo.' },
      { t: 'Prefiero contártela caminando', da: { animo: 9, energia: -3 }, dice: 'Dieron cuatro vueltas a la manzana. En la tercera apareció lo importante.' },
    ] },
  { id: 'una-cosa2', de: 'mental', cuando: 'semana', citada: true, si: (m) => !!m.equipo.mental,
    texto: (m) => `Leí tu cuaderno de cosas buenas. ¿Sabes qué se repite? Tu ${m.fuerte}. ¿Sabes qué no aparece nunca? Tu ${m.flojo}. ¿Con cuál nos quedamos?`,
    salidas: [
      { t: 'Con lo que hago bien', da: { estado: ['confianza', 5] }, dice: 'Eso no es agrandarse, es saber con qué cuentas cuando el marcador aprieta.' },
      { t: 'Con lo que no aparece', da: { xp: 6, animo: -4 }, dice: 'Mañana lo anotas primero, salga como salga. Da lata, y por eso sirve.' },
    ] },
  { id: 'partida', de: 'amigo', cuando: 'semana', cada: 54, si: (m) => sano(m) && m.edad <= 23,
    texto: gira('Nos falta uno para la partida de las once de la noche. Es una sola. Tú sabes cómo es "una sola".', 'Campeonato de pimpón en el pasillo del hotel, con dos sillas de red. Vamos en octavos y falta uno. Media hora, máximo.', 'Estamos en la azotea mirando estrellas. Ninguno se sabe los nombres, así que los estamos inventando. Sube un rato. Un rato chico.'),
    salidas: [
      { t: 'Un rato, de verdad', da: { animo: 9, conf: { amigo: 8 }, estado: ['maldormido', 1] }, dice: gira('Fueron seis. Perdieron cinco, contra unos niños que se reían en otro idioma.' , 'Duró cuatro horas. Perdiste la final con el señor que trae las toallas.', 'Inventaron quince. La mejor se llama "La Volea" y se ve desde todas partes.')},
      { t: 'Hoy no, mañana madrugo', da: { energia: 6, conf: { amigo: -4 } }, dice: gira('Pusieron en tu lugar a un primo de diez años. Dicen que juega mejor que tú.' , 'El pimpón se escuchó hasta la una. Soñaste que lo arbitrabas.', 'Te pusieron una estrella igual. Es esa que está apagada, porque madruga.')},
    ] },
  { id: 'libreto', de: 'mental', cuando: 'semana', una: true, peso: 1.6, si: (m) => sano(m) && !!m.equipo.mental && !!m.ultimo,
    texto: 'Cuando fallas te hablas en voz alta, y te dices cosas que nunca le dirías a un amigo. ¿Escribimos otro libreto, o te quedas con el tuyo?',
    salidas: [
      { t: 'Escribamos otro', da: { estado: ['mente', 5], energia: -4, vuelve: { carta: 'libreto2', entre: [5, 12] } }, dice: 'Quedó una sola línea: "Ya está, la que viene". Cabe justo entre un punto y otro.' },
      { t: 'El mío me despierta', da: { estado: ['piernas', 4], animo: -3 }, dice: 'Puede ser. Pero también despierta a toda la primera fila.' },
    ] },
  { id: 'libreto2', de: 'mental', cuando: 'semana', citada: true, si: (m) => !!m.equipo.mental && !m.lesion,
    texto: 'Ayer fallaste una fácil y dijiste "ya está, la que viene". Se escuchó hasta arriba. ¿Le regalamos la frase a alguien más, o todavía te hace falta?',
    salidas: [
      { t: 'A los niños del club', da: { conf: { hinchas: 11 }, energia: -4 }, dice: 'Ahora, cuando botan un vaso, dicen "la que viene". Las mamás tienen dudas.' },
      { t: 'Todavía la necesito yo', da: { estado: ['confianza', 3] }, dice: 'Entonces es tuya. Con el uso no se gasta, al revés.' },
    ] },
  { id: 'chalas', de: 'kine', cuando: 'semana', cada: 120, si: (m) => sano(m) && !!m.equipo.kine && m.torneosAno > 2,
    texto: gira(
      'Te revisé los pies: una uña negra, dos ampollas y un dedo que ya no quiere saber nada. Dos días en chalas y quedan como nuevos.',
      'Conté diez dedos y seis parches. Con dos días en chalas, esto vuelve a parecer un par de pies.',
    ),
    salidas: [
      { t: 'Dos días en chalas', da: { energia: 9, xp: -2 }, dice: gira('Fuiste al supermercado, al banco y a cenar en chalas. Nadie dijo nada. Los pies, sí: gracias.', 'Dos días con los dedos al sol. Al tercero, la zapatilla entró sin pelear.') },
      { t: 'Tápalos y seguimos', da: { xp: 5, energia: -6 }, dice: gira('Usé tanta tela que la zapatilla casi no cierra. Caminas como pingüino, pero caminas.', 'Te dejé los pies como momia. Corres igual que siempre, pero suenas a papel.') },
    ] },
  { id: 'reloj', de: 'preparador', cuando: 'semana', cada: 90, si: (m) => sano(m) && !!m.equipo.preparador,
    texto: gira(
      'Tu reloj dice que dormiste mal, que estás al 34 % y que por favor respires. Tus piernas dicen que hoy le ganan a cualquiera. ¿A quién le hacemos caso?',
      'El reloj te puso en rojo y te mandó una carita triste. Pero te vi subir la escalera de tres en tres. ¿A quién le creemos?',
      'Según tu reloj, hoy amaneciste con 61 años. Según tus piernas, con 19. O toca cama o toca cuesta. ¿A quién le hago caso?',
    ),
    salidas: [
      { t: 'Al reloj', da: { energia: 9, animo: -3 }, dice: gira(
        'Descansaste. El reloj te felicitó con una lucecita verde y te cayó un poco mejor.',
        'Cama temprano y teléfono lejos. Al otro día el reloj amaneció en verde, y tú también.',
        'Dormiste diez horas. Hoy el reloj dice que tienes 27. Vamos mejorando.',
      ) },
      { t: 'A mis piernas', da: { xp: 6, energia: -8 }, dice: gira(
        'Entrenaste como tren. En la noche el reloj puso "actividad inusual" y se apagó.',
        'Volaste toda la mañana. Al final el reloj preguntó si era una emergencia.',
        'Seis cuestas. En la última, el reloj ofreció llamar a un familiar.',
      ) },
    ] },
];

/** El amigo, los hinchas y los ninos. */
const APODO: Record<string, string> = { derecha: 'El Martillo', revés: 'La Puerta', saque: 'El Correo', resto: 'El Espejo', volea: 'El Portero', slice: 'El Cuchillo', toque: 'El Relojero' };
const GENTE: Carta[] = [
  { id: 'prestamo-amigo', de: 'amigo', cuando: 'semana', una: true, si: (m) => ya(m) && !m.pobre && m.va > 5,
    texto: (m) => `${m.puesto <= 60 ? 'Estoy por dejar esto, en serio. Para los viajes de todo el año me' : 'Estoy a un pasaje de dejar esto, en serio. Me'} faltan ${m.us(vale(m, 1, 9000))}. Te los devuelvo con el próximo premio, que algún día tiene que llegar.`,
    salidas: [
      { t: 'Toma, y gana un partido', da: (m) => ({ plata: -vale(m, 1, 9000), conf: { amigo: 14, agente: -6 }, vuelve: { carta: 'prestamo-amigo2', entre: [7, 14] } }), dice: 'Te mandó una foto del pasaje, una del bolso y una de él llorando. Tu representante pidió al menos un papel firmado.' },
      { t: 'No puedo, pero duerme en mi pieza', da: { conf: { amigo: 8 }, animo: 5, estado: ['maldormido', 1] }, dice: 'Ronca en dos idiomas. Pero sigue en el circuito.' },
      { t: 'No puedo, y me duele decírtelo', da: { conf: { amigo: -6 } }, dice: 'Dijo que lo entendía. Consiguió la plata con una tía que cree que juega fútbol.' },
    ] },
  { id: 'prestamo-amigo2', de: 'amigo', cuando: 'semana', citada: true,
    texto: '¡Gané dos partidos seguidos! Te debo plata y ya tengo con qué: la mitad ahora, todo a fin de mes, o te cocino hasta que me perdones.',
    salidas: [
      { t: 'La mitad, y quedamos a mano', da: (m) => ({ plata: vale(m, 0.5, 4500), conf: { amigo: 8 } }), dice: 'Te pasó los billetes doblados, con un chocolate adentro.' },
      { t: 'Todo, a fin de mes', da: (m) => ({ plata: vale(m, 1, 9000), conf: { amigo: -3, agente: 6 } }), dice: 'Llegó completo, en monedas. Las contaron juntos y sobró una.' },
      { t: 'Cocina tú', da: { energia: 9, animo: 4 }, dice: 'Hace una lasaña que merece ranking propio.' },
    ] },
  { id: 'raqueta-prestada', de: 'amigo', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 3,
    texto: 'Se me quebró la última raqueta y a ti te sobra una. Es por unas semanas. Te la devuelvo con cuerdas nuevas y sin barro, palabra.',
    salidas: [
      { t: 'Llévatela', da: (m) => ({ conf: { amigo: 12 }, plata: -vale(m, 0.3, 220), vuelve: { carta: 'raqueta-prestada2', entre: [5, 10] } }), dice: 'Se la llevó abrazada. Tú compraste otra de repuesto, sin decirle nada.' },
      { t: 'Justo es la que más uso', da: { estado: ['mente', 2], conf: { amigo: -6 } }, dice: 'Jugó con la de una niña del club, rosada y con calcomanías. Ganó.' },
    ] },
  { id: 'raqueta-prestada2', de: 'amigo', cuando: 'semana', citada: true,
    texto: 'Te traje la raqueta que me prestaste. Gané seis partidos seguidos con ella. Vengo a devolverla. No sé si se me nota la pena.',
    salidas: [
      { t: 'Quédate con ella', da: { conf: { amigo: 14 }, animo: 4 }, dice: 'No dijo nada. Le puso tu apellido en el marco, con cinta.' },
      { t: 'Gracias, la echaba de menos', da: { estado: ['confianza', 4] }, dice: 'Viene con seis partidos ganados adentro. Se siente al primer golpe.' },
    ] },
  { id: 'no-contestas', de: 'amigo', cuando: 'semana', cada: 70, si: (m) => sano(m) && m.puesto <= 80 && m.va > 20 && m.conf('amigo') < 70,
    texto: gira('¿Cambiaste de número o cambiaste de ranking? Te escribí tres veces. La última era un chiste, y era muy bueno.', 'Te vi en la tele, en un letrero y en un envase de yogur. En persona no te veo hace meses. El yogur, por lo menos, se abre.', 'Estamos en la misma ciudad, en hoteles que se miran. Te hice señas por la ventana y me contestó una señora. ¿Existes todavía?'),
    salidas: [
      { t: 'Perdón. Ven a entrenar, yo invito', da: (m) => ({ plata: -vale(m, 0.7, 2500), conf: { amigo: 14 } }), dice: gira('Llegó con el chiste impreso. Era pésimo. Se rieron toda la semana.' , 'Llegó con doce yogures con tu cara. Entrenaron en la mañana y desayunaron una semana.', 'Cruzó la calle y entrenaron juntos. La señora de la ventana también bajó: juega harto mejor que él.')},
      { t: 'Ando a mil, hablamos luego', da: { xp: 5, conf: { amigo: -10 } }, dice: gira('Te contestó con un pulgar. Uno solo.' , 'Te mandó una foto del yogur vacío. Sin texto.', 'Desde la ventana te hizo un gesto con la mano. Era un chao, o un "cuando quieras".')},
    ] },
  { id: 'brazo-zurdo', de: 'amigo', cuando: 'semana', cada: 120, si: (m) => sano(m) && m.zurdo,
    texto: 'Me toca un zurdo esta semana y eres el único que conozco. ¿Me prestas el brazo una hora? El resto de ti puede venir también.',
    salidas: [
      { t: 'Una hora, y tú llevas el agua', da: { conf: { amigo: 11 }, energia: -5 }, dice: 'Se fue con la cabeza al revés, pero contento. El agua la olvidó.' },
      { t: 'Hoy cobro como sparring', da: (m) => ({ plata: vale(m, 0.5, 80), xp: 5, conf: { amigo: -4 } }), dice: 'Te pagó y te pidió boleta. Se la hiciste a mano: "Un brazo, por hora".' },
    ] },
  { id: 'firmas', de: 'amigo', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 70,
    texto: 'Juntamos firmas para que los torneos chicos paguen mejor. Con la tuya salimos en la portada. Sin la tuya, en la página 40, al lado del horóscopo.',
    salidas: [
      { t: 'Firmo y doy la cara', da: { conf: { amigo: 12, hinchas: 5 }, fama: -0.05, vuelve: { carta: 'firmas2', entre: [14, 28] } }, dice: 'Hablaste dos minutos y te tembló la voz. En los torneos chicos lo vieron todos juntos.' },
      { t: 'Los apoyo, pero calladito', da: { conf: { agente: 9, amigo: -7 } }, dice: 'Salieron en la página 40. El horóscopo decía que era buen día para dar la cara.' },
    ] },
  { id: 'firmas2', de: 'amigo', cuando: 'semana', citada: true,
    texto: '¿Te acuerdas de lo que firmaste? Subieron los premios de los torneos chicos. Poquito, pero subieron. Hoy comí postre y brindé por ti.',
    salidas: [
      { t: 'Ahora vamos por los hoteles', da: { conf: { hinchas: 9, amigo: 6 }, energia: -6 }, dice: 'Tres reuniones y un café malísimo. Van a cambiar los colchones. Los colchones, al menos.' },
      { t: 'Que la próxima la pida otro', da: { animo: 9 }, dice: 'Te lo ganaste. Alguien te mandó un flan por correo. Llegó como llegó.' },
    ] },
  { id: 'anselmo', de: 'hinchas', firma: 'Don Anselmo, 80 años', cuando: 'semana', una: true, si: (m) => ya(m) && m.ganados > 2,
    texto: 'Me llamo Anselmo y tengo 80 años. Eres el único que me hace madrugar. Escribo a máquina y mando estampilla para la respuesta. No quiero molestar.',
    salidas: [
      { t: 'Le contesto a mano', da: { conf: { hinchas: 9 }, energia: -4, vuelve: { carta: 'anselmo2', entre: [8, 16] } }, dice: 'Te salió una hoja entera. Hacía años que no escribías tanto sin corrector.' },
      { t: 'Le mando dos entradas', da: (m) => ({ plata: -vale(m, 0.5, 300), conf: { hinchas: 6 } }), dice: 'Fue con la señora del quiosco. Aplaudió hasta tus dobles faltas.' },
    ] },
  { id: 'anselmo2', de: 'hinchas', firma: 'Don Anselmo, 80 años', cuando: 'semana', citada: true,
    texto: 'Leí tu carta en voz alta en la plaza. Ahora somos siete los que madrugamos para verte. ¿Nos explicas qué es un quiebre? Hay varias teorías.',
    salidas: [
      { t: 'Les mando un video explicando', da: { conf: { hinchas: 12 }, energia: -4 }, dice: 'Lo vieron en la sede, con galletas. Igual siguen con sus teorías.' },
      { t: 'Es cuando ustedes más gritan', da: { animo: 10 }, dice: 'Te respondieron con una foto: siete señores con un lienzo que dice "QUIEBRE".' },
    ] },
  { id: 'apodo', de: 'hinchas', firma: 'La galería', cuando: 'semana', una: true, si: (m) => ya(m) && m.ganados > 5,
    texto: (m) => `En la galería ya te pusimos sobrenombre: "${APODO[m.fuerte] ?? 'El Reloj'}", por tu ${m.fuerte}. Estaba entre ese y "El Flaco", pero flacos hay muchos.`,
    salidas: [
      { t: 'Me encanta, que se quede', da: (m) => ({ conf: { hinchas: 10 }, vuelve: { carta: 'apodo2', entre: [10, 20], dato: { apodo: APODO[m.fuerte] ?? 'El Reloj' } } }), dice: 'Ya hay un cántico. Rima con tu apellido, más o menos.' },
      { t: 'Prefiero mi nombre', da: { conf: { casa: 8 } }, dice: 'Tu mamá estuvo de acuerdo. Para algo te puso uno.' },
    ] },
  { id: 'apodo2', de: 'agente', cuando: 'semana', citada: true,
    texto: (m) => `Quieren vender poleras que digan "${m.dato.apodo}", tu sobrenombre. Ya hay mil pedidos, y uno es de tu mamá.`,
    salidas: [
      { t: 'A imprimir', da: { plata: 1.6, conf: { agente: 6 } }, dice: 'Se agotaron. Un señor compró seis, todas de tallas distintas y todas para él.' },
      { t: 'Que las regalen a los niños', da: { conf: { hinchas: 13 } }, dice: 'El sábado había treinta niños iguales en la tribuna. Para su tamaño, gritan muy fuerte.' },
    ] },
  { id: 'tarea', de: 'nino', firma: 'Emilia', cuando: 'semana', una: true, si: ya,
    texto: 'Tengo que entrevistar a alguien importante para el colegio. El alcalde no me contestó, así que pensé en ti.',
    salidas: [
      { t: 'Pregunta todo lo que quieras', da: { conf: { hinchas: 8 }, energia: -4, vuelve: { carta: 'tarea2', entre: [3, 6] } }, dice: 'Fueron cuarenta preguntas. La última era si los tenistas van al baño. Contestaste con dignidad.' },
      { t: 'Mándamelas por escrito', da: { animo: 6 }, dice: 'Llegaron con un dibujo tuyo. Tienes tres brazos y los tres pegan de derecha.' },
    ] },
  { id: 'tarea2', de: 'nino', firma: 'Emilia', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: '¡Me saqué la mejor nota con tu entrevista! El curso entero quiere verte entrenar. Somos 34 y la profe viene con parlante.',
    salidas: [
      { t: 'Que vengan los 34', da: { conf: { hinchas: 13 }, xp: -3 }, dice: 'No entrenaste nada. El parlante ganó el punto más largo.' },
      { t: 'Mejor voy yo a tu sala', da: { conf: { hinchas: 6 }, energia: -4, animo: 5 }, dice: 'Sacaste con un estuche y una goma. La goma sigue arriba de la lámpara.' },
    ] },
  { id: 'despacito', de: 'nino', firma: 'Emilia', cuando: 'semana', peso: 1.6, una: true, si: (m) => sano(m) && !!m.ultimo && !m.ultimo.gane && m.ultimo.hace <= 3 && m.ultimo.jugado,
    texto: 'Vi tu partido con mi abuelo. ¿Por qué cuando vas ganando le pegas más despacito?',
    salidas: [
      { t: 'Porque me da susto ganar', da: { estado: ['mente', 5], animo: -4 }, dice: 'A mí me pasa en las pruebas. Mi abuelo dice que hay que respirar y sumar igual.' },
      { t: '¿Lo practicamos juntos?', da: { conf: { hinchas: 7 }, xp: 3, energia: -5 }, dice: 'Llegó con raqueta y colación. Te hizo repetir el último punto hasta que te salió.' },
    ] },
  { id: 'hoyo', de: 'nino', firma: 'Emilia', cuando: 'semana', una: true, si: (m) => ya(m) && m.ganados > 0,
    texto: 'Mi raqueta tiene un hoyo. Mi mamá dice que así entra más aire. ¿Me regalas una tuya? Si puede ser, una que haya ganado.',
    salidas: [
      { t: 'Toma la que más quiero', da: { conf: { hinchas: 13 }, estado: ['raquetanueva', 2] }, dice: 'Duerme con ella. Su mamá pregunta si las cuerdas se pueden lavar.' },
      { t: 'Te arreglo la tuya', da: (m) => ({ plata: -vale(m, 0.3, 35), conf: { hinchas: 6 } }), dice: 'Quedó como nueva. Ahora dice que le falta el aire.' },
    ] },
  { id: 'mismo-gesto', de: 'nino', firma: 'Emilia', cuando: 'semana', citada: true,
    texto: (m) => `Te copié eso de que antes de sacar ${m.dato.gesto}. Lo hice en la prueba de matemáticas y la profe me mandó a la enfermería.`,
    salidas: [
      { t: '¿Y cómo te fue en la prueba?', da: { animo: 9 }, dice: 'Un siete. El gesto funciona, pero hay que explicárselo a la enfermera.' },
      { t: 'Ven, te lo enseño bien', da: { conf: { hinchas: 9 }, energia: -4 }, dice: 'Lo hizo mejor que tú. Después sacó por arriba de la reja.' },
    ] },
  { id: 'una-mano', de: 'nino', firma: 'Emilia', cuando: 'semana', una: true, si: (m) => sano(m) && m.reves === 1,
    texto: 'Mi abuelo dice que tu revés a una mano es como escribir con pluma. ¿Me enseñas? Tengo la mano chica, pero es la única que tengo libre.',
    salidas: [
      { t: 'El sábado, tú y yo', da: { estado: ['reves', 4], conf: { hinchas: 6 }, energia: -5 }, dice: 'Enseñándolo te acordaste de cómo se hacía. En la otra mano tenía un helado.' },
      { t: 'Primero a dos manos, después a una', da: { xp: 4 }, dice: 'Dijo que bueno, que esperaba. Se sentó en la banca a esperar.' },
    ] },
  { id: 'lista-nina', de: 'entrenador', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto > 20,
    texto: 'Una niña de doce años quiere jugarte un set. Ya les ganó a todos los de acá y te tiene anotado en su lista. En lápiz, pero anotado.',
    salidas: [
      { t: 'Juego en serio', da: { xp: 5, energia: -4, vuelve: { carta: 'lista-nina2', entre: [12, 24] } }, dice: 'Ganaste 6-2. Te pidió la revancha antes de darte la mano.' },
      { t: 'Le regalo un par de games', da: { animo: 7, conf: { hinchas: -3 }, vuelve: { carta: 'lista-nina2', entre: [12, 24] } }, dice: 'Se dio cuenta en el segundo. Te hizo repetir el punto, y con razón.' },
    ] },
  { id: 'lista-nina2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'La niña que te tenía en su lista ganó el nacional. Le preguntaron por su rival más difícil y dijo tu nombre. En segundo lugar. Primera quedó su prima.',
    salidas: [
      { t: 'Le pido la revancha', da: { xp: 6, energia: -5 }, dice: 'Esta vez te sacó cuatro games. Los anotó en la lista con lápiz pasta.' },
      { t: 'Le mando raquetas', da: (m) => ({ plata: -vale(m, 0.4, 450), conf: { hinchas: 13 } }), dice: 'Eligió el mismo modelo tuyo. "Yo lo voy a usar mejor", avisó.' },
    ] },
  { id: 'bostezo', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && !!m.ultimo && m.ultimo.hace <= 3 && m.puesto <= 600,
    texto: 'Subí un video tuyo bostezando en el cambio de lado. Pensé que lo iban a ver cuatro personas. Va en un millón y ya le pusieron música.',
    salidas: [
      { t: 'Déjalo, está bueno', da: { conf: { hinchas: 12 }, animo: -4 }, dice: 'Ahora la tribuna bosteza cada vez que te sientas. Es contagioso.' },
      { t: 'Bájalo, por favor', da: { conf: { casa: 5 }, estado: ['mente', 2] }, dice: 'Lo bajó al tiro. Tu abuela alcanzó a guardarlo de fondo de pantalla.' },
    ] },
  { id: 'carpa', de: 'amigo', cuando: 'semana', cada: 56, si: (m) => sano(m) && m.energia < 72 && m.va > 4,
    texto: gira('Tres días, una playa, cero pelotas. Yo pongo la carpa. Tú pones todo lo demás, porque lo único que tengo es la carpa.', 'Mi abuela tiene una casa en un lago, sin señal y con un bote que hace agua. Tres días. Yo remo y tú sacas el agua.', 'Tres días en la nieve. Ninguno de los dos ha esquiado nunca, así que vamos a estar parejos. ¿Vienes?'),
    salidas: [
      { t: 'Vamos', da: (m) => ({ plata: -vale(m, 0.6, 600), energia: 8, animo: 8 }), dice: gira('Durmieron cuatro en una carpa para dos. Al cuarto nadie lo conocía.' , 'El bote se hundió de a poquito, con dignidad. Volviste con la cabeza limpia y los zapatos mojados.', 'Bajaron sentados. El instructor dijo que eso también es un estilo, y no quiso decir cuál.')},
      { t: 'Me quedo, tengo pega', da: { xp: 8, conf: { amigo: -4 } }, dice: gira('Te mandó una foto del mar. Después otra. Después un audio del mar.' , 'Te mandó un audio de grillos. Dura seis minutos y no pasa nada más. Lo escuchaste entero.', 'Volvió con una foto abrazado a un pino. No era cariño, era un freno.')},
    ] },
  { id: 'cumple-amigo', de: 'amigo', cuando: 'semana', cada: 44, peso: 2.5, si: (m) => sano(m) && m.va > 8 && m.sem >= 21 && m.sem <= 25,
    texto: gira('El jueves cumplo años. Invité a veinte del circuito y por ahora confirmamos dos: mi mamá y yo. ¿Vienes?', 'Mañana cumplo años y me toca viajar todo el día. Va a ser mi primera torta en un aeropuerto. Sería mejor con alguien al frente. ¿Vienes?', 'Cumplo años de nuevo. Esta vez quiero algo tranquilo: una torta y un campeonato de dobles con los ojos vendados. ¿Vienes?'),
    salidas: [
      { t: 'Ahí voy a estar', da: { conf: { amigo: 14 }, energia: -5 }, dice: gira('Llevaste a medio hotel. Nadie se conocía y terminaron cantando abrazados.', 'Llegaste con torta y velas. Las velas no pasaron el control, así que sopló una linterna.', 'Hubo una sola víctima: la torta. Ganaron los que ya no veían nada desde antes.') },
      { t: 'Te llamo a las doce en punto', da: { conf: { amigo: 5 }, xp: 2 }, dice: gira('Le cantaste entero, desafinado y por teléfono. Lo dejó de tono de llamada.', 'Lo saludaron por los parlantes del aeropuerto. Habías hablado tú con la señorita.', 'Le cantaste por video. De fondo se escuchaban pelotazos y disculpas.') },
    ] },
  { id: 'laminas', de: 'nino', firma: 'Emilia', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 100 && m.va > 10,
    texto: 'Saliste en el álbum del tenis. Te tengo repetido ocho veces y nadie me quiere cambiar. No te pongas triste. A veces el que más sale es el bueno.',
    salidas: [
      { t: 'Te cambio las ocho por una firmada', da: { conf: { hinchas: 10 }, energia: -3 }, dice: 'Ahora todo su curso quiere cambiarle la tuya. Ella dice que no, ni por diez.' },
      { t: 'Pégalas todas en tu cuaderno', da: { animo: 9 }, dice: 'Te mandó la foto: ocho veces tú, con ocho bigotes distintos.' },
    ] },
  { id: 'lienzo', de: 'hinchas', firma: 'La galería', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 10 && m.conf('hinchas') >= 62,
    texto: 'Te hicimos un lienzo de treinta metros con tu cara. Quedó con un ojo más grande que el otro y ya no hay plata para otro. ¿Lo colgamos igual?',
    salidas: [
      { t: 'Cuélguenlo, me parezco', da: { conf: { hinchas: 13 }, estado: ['presion', 1] }, dice: 'Se ve desde la carretera. Dos autos pararon a preguntar si estabas bien.' },
      { t: 'Yo pongo la pintura', da: (m) => ({ plata: -vale(m, 0.3, 120), animo: 8, conf: { hinchas: 4 } }), dice: 'Te invitaron a arreglarlo con ellos. Ahora el grande es el otro ojo.' },
    ] },
  { id: 'juez', de: 'organizador', cuando: 'semana', una: true, si: (m) => sano(m) && m.va > 10,
    texto: 'Me falta un juez de línea para la final de los menores de doce. Es una hora de pie, con gorro. Los papás te van a mirar feo. Los niños, no.',
    salidas: [
      { t: 'Pásame el gorro', da: { conf: { hinchas: 8 }, animo: 4, energia: -5, vuelve: { carta: 'juez2', entre: [8, 18] } }, dice: 'Cantaste una pelota mala por un pelo. El niño te miró como si le hubieras quitado la bicicleta.' },
      { t: 'Los miro desde la sombra', da: { xp: 4 }, dice: 'Aprendiste algo: a esa edad nadie piensa en el marcador, hasta que un grande lo dice.' },
    ] },
  { id: 'juez2', de: 'organizador', cuando: 'semana', citada: true,
    texto: '¿Te acuerdas de cuando fuiste juez de línea? El niño al que le cantaste mala esa pelota ganó su primer torneo y te nombró en el discurso. Dice que era buena.',
    salidas: [
      { t: 'Era mala, y se lo explico', da: { animo: 10 }, dice: 'Le mandaste un plano con la marca. Te lo devolvió corregido, con regla.' },
      { t: 'Puede ser. Le debo un helado', da: (m) => ({ plata: -vale(m, 0.2, 12), conf: { hinchas: 12 } }), dice: 'Se comieron dos cada uno. Al despedirse admitió que había salido un poquito.' },
    ] },
];

/** Plata, marcas, papeles e invitaciones. */
const HABLAN = ['USA', 'GBR', 'AUS', 'CAN', 'NZL', 'IRL', 'RSA'], ALCANZA = ['doscientos', 'quinientos'];
/** El proximo torneo mediano de tu pais al que el ranking no te alcanza ni por ser local, si queda cerca pero alcanza a dar tiempo. */
const suTorneo = (m: Mundo) => { const x = CALENDARIO.find((t) => t.pais === m.pais && ALCANZA.includes(t.cat) && t.sem >= m.sem + 2 && t.sem <= m.sem + 14), en = x ? x.sem - m.sem : 4; return { hay: !!x && m.puesto > (x.cat === 'quinientos' ? 300 : 500), nombre: x ? x.nombre.replace('Abierto de ', '') : m.torneo.nombre, en, n: en > 3 ? 3 : 2, cuantos: en > 3 ? 'tres' : 'dos' }; };
const PLATA: Carta[] = [
  { id: 'impuestos', de: 'agente', cuando: 'semana', cada: 104, si: (m) => ya(m) && m.va > 16,
    texto: gira('Un país donde jugaste te debe plata de impuestos. El formulario tiene diecinueve páginas y una pregunta es sobre tu ganado. Vacas, me refiero.', 'Te devuelven impuestos de tres países si demuestras dónde dormiste cada noche del año. Cada noche. Tengo una caja llena de boletas con olor a hotel.', 'El banco te cobró de más en once países. Lo devuelve todo si llenas un formulario y demuestras que el que gastó eres tú.'),
    salidas: [
      { t: 'Lo lleno yo', da: { plata: 1.5, energia: -6 }, dice: gira('Declaraste cero vacas y llegó el depósito completo.' , 'Faltaba una noche de marzo. Te acordaste: fue en un aeropuerto, en el suelo. También vale.', 'Firmaste veintiséis veces. En la última ya dudabas de que fueras tú. Devolvieron todo.')},
      { t: 'Que lo haga un contador', da: { plata: 0.6 }, dice: gira('El contador cobró la mitad y encontró un error en la página 3. Era tu nombre.' , 'El contador te armó el año en una tarde. Al final anotó: "Abril, demasiada pizza".', 'Cobró su parte y te explicó todo con manzanas. Las manzanas salieron gratis.')},
    ] },
  { id: 'seguro', de: 'agente', cuando: 'semana', peso: 1.4, cada: 48, si: (m) => sano(m) && m.sem < 12,
    texto: gira('Toca renovar el seguro médico. El completo duele cuando lo pagas. El básico te cubre si te enfermas arriba de un avión, y ojalá sentado.', (m) => `Vence tu seguro médico. El completo cuesta ${m.us(1.4)}, y duele. El básico incluye una llamada y un parche, y el parche lo pones tú.`, 'Otro año, otro seguro. El completo trae clínica, kinesiólogo y helicóptero. El básico trae buena voluntad. ¿Cuál firmo?'),
    salidas: [
      { t: 'El completo', da: { plata: -1.4, conf: { casa: 5 }, marca: 'seguro-completo', borra: 'seguro-basico' }, dice: gira('Pagado. Ahora ojalá sea la plata peor gastada de tu vida.' , 'Firmado. Es la compra más aburrida de tu vida, y ojalá nunca la uses.', 'Firmado. Y no, el helicóptero no sirve para llegar a los torneos. Ya pregunté por ti.')},
      { t: 'El básico, y me cuido', da: { plata: -0.3, marca: 'seguro-basico', borra: 'seguro-completo' }, dice: gira('Listo. Mira bien antes de cruzar la calle. Y la cancha.' , 'Listo. El parche viene en camino. Trata de no tropezarte antes del jueves.', 'Buena voluntad, entonces. Voy a prender una vela, porque la vela no la cubren.')},
    ] },
  { id: 'seguro-si', de: 'agente', cuando: 'semana', peso: 14, cada: 10, si: (m) => !!m.lesion && m.hizo('seguro-completo') && m.hace('seguro-completo') < 50,
    texto: gira('Lo bueno dentro de lo malo: el seguro completo que pagaste cubre todo. Clínica de lujo, o te tratas en la casa y te devuelven la diferencia.', 'Una vez leí la letra chica y estaba a tu favor: el seguro completo cubre hasta las muletas. Clínica, o tu casa y te devuelven la diferencia.', 'Buena noticia para una mala semana: el seguro completo paga todo. Te instalas en la clínica, o te cuidas en la casa y te depositan lo que sobra.'),
    salidas: [
      { t: 'La clínica', da: { energia: 14, animo: 5 }, dice: gira('Tiene piscina tibia y sopa rica. Preguntaste si se podía arrendar por mes.' , 'Comida en bandeja y vista al parque. El de la pieza del lado ronca como motor de lancha.', 'Las enfermeras se saben tu saque de memoria. Una lo imita con el termómetro.')},
      { t: 'La casa y la diferencia', da: { plata: 2 }, dice: gira('Llegó la plata. El hielo lo pone el refrigerador, y sale gratis.' , 'Llegó el depósito. Tu mamá hizo de enfermera y no acepta propinas.', 'Depositado. Tu sillón hizo el mismo trabajo y no cobra estacionamiento.')},
    ] },
  { id: 'seguro-no', de: 'agente', cuando: 'semana', peso: 14, cada: 10, si: (m) => !!m.lesion && m.hizo('seguro-basico') && m.hace('seguro-basico') < 50,
    texto: gira('Llamé al seguro básico. Preguntaron si te lesionaste arriba de un avión. Les dije que no. El tratamiento bueno corre por tu cuenta.', 'El seguro básico mandó un parche y sus mejores deseos. El tratamiento de verdad lo tienes que poner tú. ¿Lo pagamos?', 'Estuve una hora al teléfono con el seguro básico. La música de espera es linda. Lo demás, no tanto: el tratamiento corre por tu cuenta.'),
    salidas: [
      { t: 'Lo pago igual', da: { plata: -1.8, energia: 12 }, dice: gira('Quedó bien hecho. Nadie va a volver a mencionar el avión.' , 'Dolió más la cuenta que la lesión. Pero quedó bien hecho, y eso no se paga dos veces.', 'Pagado. Todavía andas tarareando la música de espera.')},
      { t: 'Hielo, paciencia y mi mamá', da: { conf: { casa: 8 }, animo: -5 }, dice: gira('Tu mamá te hizo un caldo que, según ella, arregla los tendones.' , 'Tu mamá usó el parche, una papa y una oración. Una de las tres sirvió.', 'Reposo, hielo y teleseries. Tu mamá dice que te ve mejor. Siempre dice lo mismo, y siempre ayuda.')},
    ] },
  { id: 'empresario', de: 'agente', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto > 80,
    texto: 'Un empresario paga el triple por clases a las seis de la mañana. Pide una sola cosa: que le digas que juega bien.',
    salidas: [
      { t: 'Voy, pero le digo la verdad', da: { plata: 1.2, energia: -6, vuelve: { carta: 'empresario2', entre: [6, 12] } }, dice: 'Se quedó mudo. Después preguntó, bajito: "¿Tan mal?".' },
      { t: 'Por esa plata, juega precioso', da: { plata: 2.2, energia: -6, animo: -7, vuelve: { carta: 'empresario3', entre: [6, 12] } }, dice: 'Le dijiste "precioso" veinte veces. La última, a una pelota que salió del club.' },
      { t: 'A esa hora todavía sueño', da: { energia: 5 }, dice: 'Subió la oferta al cuádruple. Seguiste durmiendo.' },
    ] },
  { id: 'empresario2', de: 'agente', cuando: 'semana', citada: true,
    texto: 'El empresario de las seis echó a su otro profe. Dice que eres el único que no le miente, y quiere su empresa en tu manga.',
    salidas: [
      { t: 'Que la ponga', da: { plata: 2, animo: -3, conf: { agente: 5 } }, dice: 'Vende tornillos. En tu manga dice "Lo que se afloja, se aprieta". Te sirve de consejo.' },
      { t: 'Mejor sigamos entrenando', da: { plata: 0.8, animo: 8, energia: -4 }, dice: 'Ganó su primer set. Le temblaban las manos. A ti también, un poco.' },
    ] },
  { id: 'empresario3', de: 'agente', cuando: 'semana', citada: true,
    texto: 'El empresario de las seis se metió a un torneo, porque "el profe dice que juego precioso". Perdió 6-0, 6-0. Quiere hablar contigo.',
    salidas: [
      { t: 'Ahora sí le digo la verdad', da: { animo: 10 }, dice: 'Se rió fuerte. Dijo que lo sospechaba desde la pelota que salió del club.' },
      { t: 'Le digo que fue el viento', da: { plata: 1.5, animo: -6 }, dice: 'Compró un aparato para medir el viento. Te quiere a las cinco y media.' },
    ] },
  { id: 'toma-14', de: 'marca', cuando: 'semana', cada: 60, si: (m) => sano(m) && m.contratos.length > 0,
    texto: gira((m) => `Necesitamos un video tuyo diciendo "con ${m.contratos[0]} se juega distinto". Con ganas. La experiencia dice que la buena es la toma catorce.`, (m) => `Queremos una foto tuya saltando con algo de ${m.contratos[0]} en la mano y cara de felicidad natural. La natural sale, más o menos, en el salto catorce.`, (m) => `Un día de grabación para ${m.contratos[0]}. Tienes que mirar al horizonte y decir "lo siento en la muñeca". El horizonte sale bien en la toma catorce.`),
    salidas: [
      { t: 'Hago las catorce', da: { plata: 1.2, energia: -6, conf: { agente: 5 } }, dice: gira('En la catorce ya lo decías dormido. Eligieron la segunda.' , 'Catorce saltos. En la foto elegida vienes cayendo, pero se te ve muy natural.', 'En la catorce miraste al horizonte de verdad. Venía un carrito de helados.')},
      { t: 'Una sola, y a mi manera', da: { conf: { hinchas: 9, agente: -5 } }, dice: gira('Te dio un ataque de risa en la mitad. Lo subieron igual y fue lo más visto del mes.' , 'Saltaste una vez, te fuiste de lado y le caíste encima al fotógrafo. La foto es preciosa.', 'Lo dijiste bostezando. Nunca habían vendido tanto.')},
    ] },
  { id: 'lunares', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.contratos.length > 0,
    texto: (m) => `Llegó la polera que manda ${m.contratos[0]}. Es amarilla con lunares morados. Dicen que así "se lee mejor en la cancha".`,
    salidas: [
      { t: 'Me la pongo, qué más da', da: { plata: 1, conf: { hinchas: 4, agente: 6 }, animo: -6 }, dice: 'Las cámaras te encuentran al tiro. Las abejas también.' },
      { t: 'Negocia una blanca', da: { conf: { agente: -6 }, animo: 6 }, dice: 'Mandaron una blanca, con un solo lunar. Es chico. Lo miras igual.' },
    ] },
  { id: 'yes', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto > 12 && m.puesto <= 500 && m.edad <= 25 && !HABLAN.includes(m.pais),
    texto: 'Llamaron dos marcas de afuera y a todo les contestaste "yes". Ahora creen que vas a saltar en paracaídas. ¿Te busco un profe de inglés?',
    salidas: [
      { t: 'Sí, tres tardes por semana', da: (m) => ({ plata: -vale(m, 0.5, 1800), energia: -4, fama: 0.1, conf: { agente: 6 } }), dice: 'Ya sabes pedir cancha, toalla y perdón. Con eso se vive.' },
      { t: 'Con el "yes" me ha ido bien', da: { animo: 5, conf: { hinchas: 5 }, vuelve: { carta: 'paracaidas', entre: [6, 12] } }, dice: 'Diste una entrevista de cuatro palabras y un abrazo. La vio medio mundo.' },
    ] },
  { id: 'paracaidas', de: 'agente', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `Llegó la fecha del paracaídas, ese al que le dijiste "yes". Pagan ${m.us(2)} y el instructor solo habla inglés. ¿Saltas?`,
    salidas: [
      { t: 'Yes', da: { plata: 2, animo: -4, energia: -7, conf: { agente: 6 } }, dice: 'Gritaste en cuatro idiomas. El instructor aprendió dos palabras nuevas y ninguna se puede escribir.' },
      { t: '¿Cómo se dice "no"?', da: { animo: 9, conf: { agente: -6 } }, dice: 'Se dice igual. Te costó menos de lo que creías.' },
    ] },
  { id: 'pueblo', de: 'organizador', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto <= 900 && m.va > 6,
    texto: 'Inauguran canchas en un pueblo a tres horas. Van cuatrocientas personas, una banda y un alcalde que quiere hacer el primer saque.',
    salidas: [
      { t: 'Voy, y que saque el alcalde', da: { conf: { hinchas: 13 }, energia: -6, vuelve: { carta: 'mural', entre: [8, 16] } }, dice: 'El saque del alcalde salió de la cancha, del club y del pueblo. Lo aplaudieron de pie.' },
      { t: 'Esta semana descanso', da: { energia: 8 }, dice: 'Fue otro jugador. Le dieron una torta con forma de raqueta. Te mandó la foto.' },
    ] },
  { id: 'mural', de: 'organizador', cuando: 'semana', citada: true,
    texto: 'El pueblo de las canchas nuevas te pintó un mural. Quedó igualito a tu tío. Quieren que vayas a inaugurarlo.',
    salidas: [
      { t: 'Voy, y llevo a mi tío', da: { conf: { hinchas: 9, casa: 5 }, energia: -6 }, dice: 'Tu tío firmó más autógrafos que tú. Está insoportable.' },
      { t: 'Les pago un buen pintor', da: (m) => ({ plata: -vale(m, 0.6, 4000), conf: { hinchas: 7 } }), dice: 'Ahora sí eres tú. En el pueblo dicen que antes tenías más carácter.' },
    ] },
  { id: 'pieza-lejos', de: 'agente', cuando: 'semana', una: true, peso: 1.6, si: (m) => sano(m) && ['S', 'O'].includes(zonaDe(m.pais)) && m.puesto > 20 && m.puesto <= 450 && m.sem > 8 && m.sem < 22 && !m.pobre,
    texto: 'Entre abril y julio se juega casi todo en Europa, y tú cruzas el mar cada dos semanas. Hay una pieza en arriendo al lado de un club. Es chica, pero tiene ventana.',
    salidas: [
      { t: 'La arriendo', da: (m) => ({ plata: -vale(m, 2, 6000), energia: 14, conf: { casa: -6 }, vuelve: { carta: 'plato', entre: [6, 12] } }), dice: 'Si estiras los brazos tocas las dos paredes. La ventana da a otra ventana.' },
      { t: 'Vuelvo a mi casa cada vez', da: { conf: { casa: 10 }, energia: -7 }, dice: 'Catorce horas de avión para dormir en tu cama. Valió cada una.' },
    ] },
  { id: 'plato', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: 'Desde que arrendaste allá, mi mamá le sigue poniendo plato a tu puesto. No te lo quería contar. ¿Vienes un fin de semana?',
    salidas: [
      { t: 'Voy el viernes', da: { conf: { casa: 13 }, animo: 6, energia: -8 }, dice: 'Había dos platos en tu puesto, por si llegabas con hambre.' },
      { t: 'Que venga ella, yo pago', da: (m) => ({ plata: -vale(m, 1.2, 2800), conf: { casa: 12 } }), dice: 'Limpió la pieza en una mañana. Encontró otra ventana, que no habías visto.' },
    ] },
  { id: 'mensajes', de: 'agente', cuando: 'semana', peso: 4, cada: 100, si: (m) => ya(m) && !!m.ultimo && !m.ultimo.gane && m.ultimo.hace <= 2 && m.ultimo.sorpresa < -0.25 && m.puesto <= 250,
    texto: gira((m) => `Después del partido con ${m.ultimo?.apellido ?? 'ese rival'} te llegaron cientos de mensajes feos, casi todos de gente que apostó. No tienes por qué leerlos tú.`, (m) => `Cerré por hoy los comentarios de tus redes. Después de ${m.ultimo?.apellido ?? 'ese partido'} entró mucha gente enojada por su apuesta. Nada de eso es culpa tuya. ¿Qué hacemos?`),
    salidas: [
      { t: 'Que los vea otra persona', da: { animo: 8, conf: { hinchas: -4 } }, dice: gira('Cambiamos las claves por unos días. Duerme tranquilo, que de esto nos encargamos nosotros.' , 'Bien. Si aparece algo importante te lo cuento yo, con calma y de día.')},
      { t: 'Denunciemos los graves', da: { conf: { agente: 9 }, energia: -4 }, dice: gira('Quedó todo en manos de los que saben. Hiciste bien en no guardártelo.' , 'Mandamos todo, con fecha y captura. Hay un equipo que se dedica a esto, y es bueno.')},
      { t: 'Les contesto a los que apoyan', da: { conf: { hinchas: 9 }, energia: -4 }, dice: gira('Había más cariño del que parecía. Estaba más abajo, como siempre.' , 'Respondiste treinta. Una señora escribió que con eso se le arregló la semana.')},
    ] },
  { id: 'control', de: 'agente', cuando: 'semana', cada: 104, si: (m) => ya(m) && m.puesto <= 100,
    texto: gira('Para el control antidopaje hay que decir una hora fija en que te encuentran, todos los días del año. ¿Cuál anoto?', 'Hay que renovar tu hora para el control antidopaje. Uno puso las cinco de la tarde y lo pillaron en la peluquería, a medio corte. ¿Cuál anoto?', 'Formulario nuevo: una hora fija, todos los días, para el control antidopaje. Las horas elegantes ya se acabaron. Quedan estas dos.'),
    salidas: [
      { t: 'Las seis de la mañana', da: { estado: ['maldormido', 2], animo: 5 }, dice: gira('Llegaron el primer día, a las 6:01. Uno te pidió una foto para su hijo.' , 'Golpearon a las 6:02. Abriste dormido y saludaste primero al perchero.', 'Vinieron tres días seguidos, a las seis en punto. Ya saben cómo te gusta el café.')},
      { t: 'Las diez de la noche', da: { energia: 5, animo: -5 }, dice: gira('Se acabaron las comidas largas. La Cenicienta tenía mejor horario que tú.' , 'Llegan cuando ya estás en pijama. El señor del control también bosteza.', 'Te perdiste un cumpleaños, un cine y un asado. Pero duermes hasta tarde.')},
    ] },
  { id: 'especialista', de: 'agente', cuando: 'semana', cada: 110, si: (m) => sano(m) && m.puesto <= 500 && !m.pobre,
    texto: gira((m) => `Un campeón de dobles retirado enseña volea por ${m.us(vale(m, 1.3, 9000))} la semana. ${m.equipo.entrenador ?? 'Don Lalo'} dice que eso también lo sabe hacer. Lo dijo mirando al techo.`, (m) => `Una leyenda del saque y volea anda en la ciudad. Cobra ${m.us(vale(m, 1.3, 9000))} por una semana y llega en bicicleta. ${m.equipo.entrenador ?? 'Don Lalo'} pregunta para qué, si la red no se ha movido.`, (m) => `Me ofrecen a un genio de la red por ${m.us(vale(m, 1.3, 9000))} la semana. No habla: dibuja todo en servilletas. ${m.equipo.entrenador ?? 'Don Lalo'} dice que para dibujar también hay lápices en el club.`),
    salidas: [
      { t: 'Contrátalo por una semana', da: (m) => ({ plata: -vale(m, 1.3, 9000), estado: ['volea', 6], conf: { entrenador: -7 } }), dice: gira('Te enseñó a llegar quieto a la red y a contar anécdotas larguísimas.' , 'Te hizo volear con una bandeja en vez de raqueta. Se rompieron cinco vasos y quedó el gesto.', 'Quedaron veinte servilletas pegadas en la pared. Subes a la red y las ves todas.')},
      { t: 'Me enseñan en casa', da: { conf: { entrenador: 11 }, estado: ['volea', 1] }, dice: gira('Practicaron con un balde y una escoba. Funcionó más de lo que debería.' , 'Desempolvó sus propios trucos. Uno era gritar "¡sube!". Funciona.', 'El dibujo parece un pollo. Pero el pollo está muy bien parado en la red.')},
    ] },
  { id: 'recepcionista', de: 'organizador', cuando: 'semana', peso: 2, cada: 52, si: (m) => sano(m) && !m.torneo.entras && m.energia > 35 && ((m.torneo.cat === 'doscientos' && m.puesto <= 350) || (['quinientos', 'mil'].includes(m.torneo.cat) && m.puesto <= 160)),
    texto: gira((m) => `Se me bajaron dos del cuadro ${del(m.torneo.nombre)}. Si llegas mañana a las nueve, juegas. Si llegas a las nueve y diez, juega el recepcionista del hotel.`, (m) => `Un virus de estómago me dejó sin medio cuadro ${del(m.torneo.nombre)}. Si llegas mañana a las nueve, juegas. Si no llegas, juega mi sobrino, que es de ajedrez.`),
    salidas: [
      { t: 'Voy con lo puesto', da: (m) => ({ invita: true, plata: -vale(m, 0.5, 900), energia: -10 }), dice: gira('Llegaste a las 8:52, con un zapato desabrochado. El recepcionista guardó la raqueta.' , 'Entraste corriendo a las 8:55. El sobrino guardó la raqueta y sacó el tablero.')},
      { t: 'Sigo con mi plan', da: { energia: 4, conf: { entrenador: 5 } }, dice: gira('El recepcionista perdió 6-0, 6-1. Enmarcó el 1.' , 'El sobrino perdió 6-0, 6-0. Explicó que había calculado mal la apertura.')},
    ] },
  { id: 'invitacion', de: 'organizador', cuando: 'semana', cada: 90, peso: 14, si: (m) => sano(m) && m.torneo.local && !m.torneo.entras && ALCANZA.includes(m.torneo.cat) && m.puesto <= 1700 && m.va > 4 && m.hace('libreta') > 20,
    texto: gira((m) => `Me queda una invitación para el torneo de tu país, ${el(m.torneo.nombre)}, y la quiere medio mundo. Convénceme en una frase.`, (m) => `Otra vez ${m.torneo.nombre}, otra vez una sola invitación y otra vez once personas llamándome. Tú no llamaste. Por eso te llamo yo. ¿Qué me ofreces?`, (m) => `Tengo en el bolsillo la última invitación para ${m.torneo.nombre}. Ya me la pidieron un ministro, un cantante y un niño de siete. El niño casi me convence. ¿Y tú?`),
    salidas: [
      { t: 'Te lleno la tribuna de tíos', da: { invita: true, plata: -0.8, estado: ['presion', 1] }, dice: gira('Adentro. Tus tíos llegaron en micro, con un lienzo y tres coolers.' , 'Adentro. Llegaron cuarenta y uno. El que más gritó no era tío de nadie.', 'Adentro. Uno llevó una olla, y al segundo día había fila para el almuerzo.')},
      { t: 'Hago clases gratis toda la semana', da: { invita: true, energia: -10 }, dice: gira('Adentro. Sesenta niños en dos días. Uno te ganó un punto y lo contó en la tele.' , 'Adentro. Terminaste enseñándole hasta al señor de los estacionamientos. Tiene buen revés.', 'Adentro. El niño de siete llegó primero todos los días. La próxima invitación ya se la prometí.')},
      { t: 'Prefiero ganármela', da: { conf: { entrenador: 11 }, animo: 5 }, dice: gira('Eso no me lo había dicho nadie. Me quedé mirando el teléfono un rato.' , 'Se la di a otro. Perdió rápido y preguntó por ti. Le dije que venías por la otra puerta.', 'Se la llevó el niño de siete, para guardarla. La tiene enmarcada, arriba de su cama.')},
    ] },
  { id: 'libreta', de: 'organizador', cuando: 'semana', cada: 44, peso: 12, si: (m) => sano(m) && suTorneo(m).hay,
    texto: gira((m) => `Para ${el(suTorneo(m).nombre)}, el torneo de tu país, me queda una invitación y tengo tres nombres en la libreta. Uno es el tuyo. Gana ${suTorneo(m).cuantos} partidos antes de esa semana y te la guardo.`, (m) => `Abrí la libreta y tu nombre está ahí, entre otros dos. Tengo una sola invitación para ${el(suTorneo(m).nombre)}, el torneo de tu país. Gana ${suTorneo(m).cuantos} partidos antes de esa semana y es tuya.`),
    salidas: [
      { t: 'Trato: anótame con lápiz pasta', da: (m) => { const x = suTorneo(m); return { marca: 'libreta', promete: { id: 'libreta', a: 'hinchas', texto: `Ganar ${x.n} partidos antes de ${el(x.nombre)}`, reto: { tipo: 'ganar', n: x.n }, semanas: x.en - 1, bien: { conf: { hinchas: 6 }, vuelve: { carta: 'libreta-si', entre: [1, 1], dato: { torneo: x.nombre, ano: String(m.ano) } } }, mal: { vuelve: { carta: 'libreta-no', entre: [1, 1], dato: { torneo: x.nombre, ano: String(m.ano) } } }, diceBien: 'Ganaste los partidos que te pidieron. Tu nombre está subrayado en la libreta, con lápiz pasta.', diceMal: 'No alcanzaron los partidos. El director cerró la libreta, pero despacito.' } }; }, dice: gira('Te anotó. A los otros dos les pidió lo mismo, así que mejor apúrate.', 'Te subrayó dos veces. El papel quedó casi transparente.') },
      { t: 'Mejor anota a mi amigo', da: (m) => ({ marca: 'libreta', conf: { amigo: 15 }, vuelve: { carta: 'libreta-amigo', entre: [suTorneo(m).en + 1, suTorneo(m).en + 2], dato: { torneo: suTorneo(m).nombre } } }), dice: gira((m) => `${m.amigo} saltó en la cama del hotel hasta que la cama dijo basta.`, (m) => `Cuando le contaste a ${m.amigo}, pidió que se lo repitieras. Tres veces.`) },
    ] },
  { id: 'libreta-si', de: 'organizador', cuando: 'semana', citada: true, si: (m) => m.torneo.nombre === m.dato.torneo && m.dato.ano === String(m.ano),
    texto: (m) => (m.lesion ? 'Cumpliste: ganaste los partidos que te pedí. Y justo ahora, esa lesión. Una invitación no se guarda en el refrigerador, ya probé. ¿Vienes igual a la tribuna o se la doy a otro?' : m.torneo.entras ? `Tenía tu invitación lista y acabo de ver la lista: entraste solo, por ranking. Nunca me había gustado tanto romper un papel. ¿Cómo llegas?` : `Cumpliste: ganaste los partidos que te pedí. Aquí está tu invitación para ${el(m.dato.torneo)}, con timbre y todo. ¿Cómo llegas?`),
    salidas: [
      { t: 'Con toda la familia, en micro', da: (m) => ({ ...(m.torneo.entras || m.lesion ? {} : { invita: true as const }), plata: -vale(m, 0.7, 1500), conf: { casa: 14 } }), dice: 'Llegaron treinta y dos. El chofer se bajó con ellos y ya no quiso volver.' },
      { t: 'Calladito, a lo mío', si: (m) => !m.lesion, da: (m) => ({ ...(m.torneo.entras ? {} : { invita: true as const }), estado: ['mente', 3] }), dice: 'Entraste por la puerta de atrás. El guardia te pidió la credencial y después un autógrafo.' },
      { t: 'Dásela a mi amigo', si: (m) => !!m.lesion, da: { conf: { amigo: 11 } }, dice: (m) => `${m.amigo} te dedicó el primer punto. Lo perdió, pero te lo dedicó.` },
    ] },
  { id: 'libreta-no', de: 'organizador', cuando: 'semana', citada: true, si: (m) => m.torneo.nombre === m.dato.torneo && m.dato.ano === String(m.ano) && !m.torneo.entras && !m.lesion,
    texto: (m) => `No alcanzaste los partidos y la invitación ya tiene dueño. Pero esta semana los grandes necesitan con quién practicar en ${el(m.dato.torneo)}. ¿Vienes igual?`,
    salidas: [
      { t: 'Voy, aunque sea de sparring', da: { xp: 6, energia: -8 }, dice: 'Practicaste con cuatro de los buenos. Uno preguntó quién eras y lo anotó. Con lápiz pasta.' },
      { t: 'Compro entrada y miro', da: (m) => ({ plata: -vale(m, 0.2, 90), estado: ['resto', 4] }), dice: 'Desde arriba se ve todo. A la tercera fila ya sabías para dónde iba a sacar cada uno.' },
    ] },
  { id: 'libreta-amigo', de: 'amigo', cuando: 'semana', citada: true,
    texto: (m) => `Jugué ${m.dato.torneo ? `en ${el(m.dato.torneo)} ` : ''}con la invitación que me dejaste. Perdí en primera ronda, pero gané un set y mi mamá guardó la toalla. ¿Cómo te lo pago?`,
    salidas: [
      { t: 'Con una semana de peloteo', si: (m) => !m.lesion, da: { xp: 5, energia: -6 }, dice: 'Llegó antes que tú todos los días. Eso no había pasado nunca.' },
      { t: 'Con la mitad del premio', da: { plata: 1.3, conf: { amigo: -4 } }, dice: 'Llegó en un sobre que decía "para mi representante". Te reíste, y el sobre lo guardaste.' },
      { t: 'Con la toalla', si: (m) => !!m.lesion, da: { animo: 9 }, dice: 'Su mamá la mandó planchada, con una nota: "Cuídala, que tiene un set ganado".' },
    ] },
  { id: 'buzo', de: 'federacion', cuando: 'semana', peso: 1.8, cada: 48, si: (m) => sano(m) && m.puesto <= (MUCHOS.includes(m.pais) ? 90 : 500) && m.sem > 26 && m.sem < 42,
    texto: gira('Viene la serie por países y te quiero en el equipo. Son diez días, no se cobra nada y el buzo es horrible. Pero es el buzo.', 'Otra vez la serie por países. Son diez días sin cobrar, pero hay buzo nuevo: lo diseñó mi cuñado. No te mando foto, para no influir. ¿Vienes?', 'La serie es de visita, en una ciudad con frío y contra gente que no se ríe. Diez días, gratis, por tu país. ¿Te anoto?'),
    salidas: [
      { t: 'Cuenta conmigo', da: { conf: { hinchas: 14 }, energia: -10, vuelve: { carta: 'buzo-si', entre: [8, 20] } }, dice: gira('Te quedó grande de mangas y corto de piernas. Cantaste el himno mirándolo.' , 'El buzo tiene el cierre en la espalda. Cantaste el himno bien fuerte, para que te miraran la cara.', 'Hacía tanto frío que el buzo horrible pasó a ser precioso. Dormiste con él puesto.')},
      { t: 'Este año necesito parar', da: { energia: 10, conf: { hinchas: -8 }, vuelve: { carta: 'buzo-no', entre: [8, 20] } }, dice: gira('Se lo pusieron a otro. Le quedó bien, para colmo.' , 'Fue otro. Se puso el buzo, me miró, y entendí por qué decías que no.', 'Fue otro. Los del otro equipo se rieron una sola vez, y parece que fue peor.')},
    ] },
  { id: 'buzo-si', de: 'federacion', cuando: 'semana', citada: true,
    texto: gira('No se nos olvida que te pusiste el buzo cuando te llamamos. Tengo varias cosas sobre la mesa y solo puedo darte una.', 'Los que se pusieron el buzo cuando llamé tienen un cajón aparte en mi escritorio. Abrí el tuyo. De aquí puedo sacar una sola cosa.'),
    salidas: [
      { t: 'La plata para viajes', da: { plata: 2.2 }, dice: gira('Firmado y timbrado. Pide las boletas hasta del café, que después me las piden a mí.' , 'Firmado en tres copias. La tercera no sé para qué es, pero siempre la piden.')},
      { t: 'El kinesiólogo de la selección', da: { energia: 14 }, dice: gira('Tiene manos de panadero y cuenta chistes de médicos. Saliste nuevo.' , 'Te dejó como nuevo y te contó la vida entera de su perro.')},
      { t: 'La invitación de esta semana', si: (m) => !m.lesion && !m.torneo.entras && ((m.torneo.cat === 'doscientos' && m.puesto <= 500) || (m.torneo.cat === 'quinientos' && m.puesto <= 200)), da: { invita: true, estado: ['presion', 1] }, dice: gira('Hice dos llamadas. Estás en el cuadro. Ahora te toca a ti.' , 'Fue una llamada larga, pero estás adentro. No me hagas quedar mal.')},
    ] },
  { id: 'buzo-no', de: 'federacion', cuando: 'semana', citada: true,
    texto: gira('Este año la ayuda es para los que fueron a la serie. Así son las reglas, y las escribí yo. Pero te dejo una puerta: cien niños, el sábado, una clínica.', 'La ayuda se la llevaron los que fueron a la serie. A ti te puedo ofrecer cien niños, un sábado y un megáfono que a veces funciona.'),
    salidas: [
      { t: 'Voy a la clínica', da: { conf: { hinchas: 10 }, plata: 0.8, energia: -8 }, dice: gira('Quedaste afónico y con noventa y nueve amigos nuevos. Uno se quedó dormido.' , 'El megáfono no funcionó. Tú sí. Inventaste un juego que todavía nadie entiende.')},
      { t: 'Me las arreglo solo', da: { conf: { entrenador: 8 }, animo: 4 }, dice: gira('Está bien. La puerta no la cierro, eso sí. Está medio descuadrada.' , 'Se entiende. El megáfono lo devolví, así que tampoco te perdiste tanto.')},
    ] },
  { id: 'cereal', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 250 && m.va > 10,
    texto: 'Una marca de cereal quiere tu cara en la caja. Hay que comerlo frente a la cámara y sonreír. Lo probé: el cereal sabe a la caja.',
    salidas: [
      { t: 'Sonrío y mastico', da: { plata: 1.8, animo: -5, conf: { agente: 5 } }, dice: 'Fueron veintidós cucharadas. En la foto sonríes solo con los ojos, que era lo único seco.' },
      { t: 'Solo si cambian la receta', da: { animo: 5, conf: { agente: -4 }, vuelve: { carta: 'cereal2', entre: [8, 18] } }, dice: 'Quedaron de pensarlo. Nadie les había dicho la verdad con la boca llena.' },
    ] },
  { id: 'cereal2', de: 'agente', cuando: 'semana', citada: true,
    texto: '¡Cambiaron la receta! El cereal que no quisiste ahora tiene miel, y en la caja sales tú. Te pagan, o mandan mil cajas a los colegios. Las dos no.',
    salidas: [
      { t: 'Que paguen', da: { plata: 2.1, conf: { agente: 5 } }, dice: 'Se agotó en una semana. Tu mamá compró diez cajas y recortó las diez.' },
      { t: 'Las mil cajas', da: { conf: { hinchas: 14 }, animo: 3 }, dice: 'En los recreos juegan a sonreír con la boca llena. Las profes no te quieren tanto.' },
    ] },
  { id: 'tortuga', de: 'agente', cuando: 'semana', una: true, si: (m) => sano(m) && m.torneo.entras && m.puesto <= 150 && m.va > 8,
    texto: 'En la tele hay una tortuga que adivina campeones comiéndose una lechuga. Esta semana se comió la tuya. Nunca ha acertado. ¿Decimos algo?',
    salidas: [
      { t: 'Que le lleven más lechuga', da: { conf: { hinchas: 10 }, estado: ['presion', 1] }, dice: 'Mostraron tu saludo en las noticias. La tortuga durmió durante toda la nota.' },
      { t: 'Que elija a otro, por favor', da: { estado: ['mente', 3], conf: { hinchas: -3 } }, dice: 'Le pusieron otra lechuga al lado. Se comió las dos.' },
    ] },
  { id: 'juveniles', de: 'federacion', cuando: 'semana', una: true, si: (m) => ya(m) && m.edad >= 23 && m.puesto <= 500 && m.va > 10,
    texto: 'Mañana sale la primera gira de los juveniles. Son cuatro, tienen quince años y están más blancos que las medias. ¿Vienes a hablarles un rato?',
    salidas: [
      { t: 'Les cuento mi peor viaje', da: { conf: { hinchas: 9 }, energia: -4, vuelve: { carta: 'juveniles2', entre: [4, 8] } }, dice: 'Les contaste de la maleta, el bus y la fiebre. Se fueron riendo, que era la idea.' },
      { t: 'Que vengan a pelotear conmigo', si: (m) => !m.lesion, da: { xp: 4, energia: -6 }, dice: 'Dos horas contra los cuatro. El más callado te hizo un passing y pidió perdón.' },
      { t: 'Les mando un audio largo', si: (m) => !!m.lesion, da: { animo: 7 }, dice: 'Lo escucharon en el bus, los cuatro con un solo audífono.' },
    ] },
  { id: 'juveniles2', de: 'federacion', cuando: 'semana', citada: true,
    texto: 'Volvieron los cuatro juveniles que despediste. Perdieron todos en primera ronda, les extraviaron una maleta y dicen que fue el mejor viaje de su vida.',
    salidas: [
      { t: 'Que vengan mañana a las siete', da: { conf: { hinchas: 11 }, energia: -5 }, dice: 'Llegaron a las seis y media. El más callado trajo pelotas nuevas.' },
      { t: 'Una maleta nueva, de mi parte', da: (m) => ({ plata: -vale(m, 0.3, 180), animo: 9 }), dice: 'Le pusieron tu nombre a la maleta. Ya se perdió una vez, y volvió.' },
    ] },
  { id: 'set-sentado', de: 'federacion', cuando: 'semana', una: true, si: (m) => sano(m) && m.va > 14,
    texto: 'La escuela de tenis en silla de ruedas te desafía a un set. Las reglas son casi las mismas. La diferencia es que tú también juegas sentado.',
    salidas: [
      { t: 'Acepto, pásame una silla', da: { estado: ['toque', 5], energia: -6 }, dice: 'Perdiste 6-1, y el 1 fue de cortesía. Volviste con los brazos molidos y otra mano para la dejada.' },
      { t: 'Les compro una silla de juego', da: (m) => ({ plata: -vale(m, 1, 5000), conf: { hinchas: 15 } }), dice: 'La estrenaron esa misma tarde. Va tan rápido que le pusieron patente.' },
    ] },
  { id: 'red', de: 'encordador', cuando: 'semana', una: true, peso: 1.6, si: (m) => ya(m) && !!m.equipo.encordador && m.va > 10,
    texto: 'Junté los restos de cuerda de todo el año: cuatro kilos. Alcanza para tejer la red de una escuela que no tiene. O los vendo y vamos a medias.',
    salidas: [
      { t: 'Tejamos la red', da: { conf: { hinchas: 12 }, energia: -5 }, dice: 'Quedó de cuatro colores, según tus rachas. Los niños dicen que las pelotas rebotan contentas.' },
      { t: 'Véndelos, a medias', da: (m) => ({ plata: vale(m, 0.8, 400), animo: 7 }), dice: 'Los compró un artista y los hizo lámpara. La lámpara cuesta más que un auto usado.' },
    ] },
];

/** Cuando alguien ya confia harto en ti, o casi nada. Aqui se nota lo que has ido eligiendo. */
const CONFIANZA: Carta[] = [
  { id: 'cuaderno', de: 'entrenador', cuando: 'semana', peso: 2.5, una: true, si: (m) => sano(m) && m.conf('entrenador') >= 80,
    texto: 'Ya nos entendemos sin hablar, así que te voy a mostrar mi cuaderno. Son treinta años de apuntes y un solo secreto. Cuesta dos semanas y no se olvida más.',
    salidas: [
      { t: 'Practiquemos el secreto', da: { xp: 9, energia: -9 }, dice: 'El secreto era respirar antes de pegar. Lo demás eran recetas de cocina.' },
      { t: 'Guárdalo para un día grande', da: { estado: ['confianza', 4] }, dice: 'Cerró el cuaderno. Con saber que existe ya te cambió la cara.' },
    ] },
  { id: 'otra-cosa', de: 'entrenador', cuando: 'semana', peso: 9, cada: 90, si: (m) => sano(m) && m.conf('entrenador') <= 38,
    texto: 'Yo digo una cosa, tú anotas otra y en la cancha sale una tercera. Así no le servimos a nadie. ¿Probamos una semana a mi manera?',
    salidas: [
      { t: 'Una semana a tu manera', da: { conf: { entrenador: 15 }, animo: -5 }, dice: 'Fue ordenada, fome y en silencio. El viernes te dijo "bien". Nunca te lo había dicho.' },
      { t: 'Mejor cada uno en lo suyo', da: { estado: ['mente', 4], conf: { entrenador: -5 } }, dice: 'Dejó los conos puestos y se fue por un café. Los conos no opinan.' },
    ] },
  { id: 'se-te-olvido', de: 'casa', firma: 'Tu mamá', cuando: 'semana', peso: 9, cada: 40, si: (m) => ya(m) && m.conf('casa') <= 57,
    texto: gira('Hola, soy tu mamá. Te lo digo por si se te había olvidado la voz.', 'Puse tu foto en la mesa, para acordarme de con quién comía. Tu papá le sirvió sopa. ¿Cómo has estado?'),
    salidas: [
      { t: 'Perdón. Voy este domingo', da: { conf: { casa: 14 }, energia: -6 }, dice: gira('No te retó. Te sirvió dos platos, que viene a ser lo mismo.' , 'Te abrió la puerta y preguntó quién eras. Se rió, pero un poquito después.')},
      { t: 'Cuéntame todo, tengo una hora', da: { conf: { casa: 8 }, animo: 4, xp: -2 }, dice: gira('Te contó todo. Hasta lo del gásfiter, que por sí solo son veinte minutos.' , 'Hablaron hasta que se te acabó la batería. Dijo que a la foto no le pasa eso.')},
    ] },
  { id: 'colecta', de: 'casa', firma: 'Tu papá', cuando: 'semana', peso: 3, una: true, si: (m) => ya(m) && m.pobre && m.puesto > 120 && m.conf('casa') >= 72 && m.va > 6,
    texto: (m) => `Hicimos una colecta: tu tía, el vecino y hasta el del almacén. Son ${m.us(1.3)}. No es préstamo. Es que cuando juegas, la cuadra entera se queda despierta.`,
    salidas: [
      { t: 'Gracias. Juego por la cuadra', da: { plata: 1.3, estado: ['presion', 2], vuelve: { carta: 'colecta2', entre: [8, 18] } }, dice: 'El sobre olía a sándwich. Adentro venía también un sándwich.' },
      { t: 'Con eso, hagan un asado', da: { conf: { casa: 7 }, animo: 9 }, dice: 'Lo hicieron y pusieron tu silla. Vacía, pero con plato servido.' },
    ] },
  { id: 'colecta2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'En la cuadra preguntan cómo va lo de la colecta. No quieren la plata de vuelta. Quieren pelotas firmadas, una foto y que digas "hola, cuadra" en la tele.',
    salidas: [
      { t: 'Voy yo, con las pelotas', da: { conf: { casa: 9, hinchas: 5 }, energia: -6 }, dice: 'Firmaste cincuenta. Una se fue al techo del almacén y ahí se queda, dijeron, de recuerdo.' },
      { t: 'Se la devuelvo con aumento', da: { plata: -1.7, conf: { casa: 15 } }, dice: 'Pusieron un foco nuevo en la esquina. Todos le dicen "el foco del tenista".' },
    ] },
  { id: 'en-zapatillas', de: 'agente', cuando: 'semana', peso: 9, una: true, si: (m) => ya(m) && m.puesto <= 700 && m.conf('agente') <= 34,
    texto: 'Te consigo reuniones y llegas en zapatillas, tarde y con hambre. Yo digo que eres auténtico, pero ya nadie me cree. ¿Me ayudas a ayudarte?',
    salidas: [
      { t: 'Voy a las próximas tres', da: { conf: { agente: 14 }, energia: -6, fama: 0.03 }, dice: 'Fuiste peinado y a la hora. En la tercera te pidieron el carnet para creerte.' },
      { t: 'Véndeme así, en zapatillas', da: { conf: { hinchas: 6, agente: -4 }, vuelve: { carta: 'en-zapatillas2', entre: [6, 14] } }, dice: 'Salió una campaña que se llama "Así no más". Eres tú, comiéndote un sándwich.' },
    ] },
  { id: 'en-zapatillas2', de: 'agente', cuando: 'semana', citada: true,
    texto: 'La campaña "Así no más" la vio medio país. Ahora una sandwichería quiere ponerle tu apellido a un pan con queso. Pagan, o donan mil. Tú dirás.',
    salidas: [
      { t: 'Que paguen, y con tomate', da: { plata: 1.7, conf: { agente: 6 } }, dice: 'Es el más pedido. Tu mamá dice que el suyo queda mejor, y tiene razón.' },
      { t: 'Los mil, para los clubes chicos', da: { conf: { hinchas: 14 } }, dice: 'Ese sábado nadie entrenó en ninguna parte. Fue un gran sábado.' },
    ] },
  { id: 'clausula', de: 'agente', cuando: 'semana', peso: 9, cada: 100, si: (m) => ya(m) && m.contratos.length > 0 && m.conf('agente') >= 58,
    texto: gira('Peleé tu contrato hasta las tres de la mañana y gané. Puedo sacarte plata ahora, o una cláusula que paga más si sigues subiendo.', 'Me tomé seis cafés con el gerente y aflojó. Hay un bono al contado, o una cláusula: un porcentaje de todo lo que vendas de aquí en adelante.'),
    salidas: [
      { t: 'La plata ahora', da: { plata: 2 }, dice: gira('Depositado. El gerente todavía anda buscando su lapicera.' , 'Transferido. El gerente pidió el café número siete, para la pena.')},
      { t: 'La cláusula', da: { fama: 0.1 }, dice: gira('La firmaron sin leerla. Yo sí la leí, porque la escribí yo.' , 'Firmaron. Ahora cada polera tuya que pasa por la calle te saluda un poquito.')},
    ] },
  { id: 'el-bus', de: 'hinchas', firma: 'La galería', cuando: 'semana', peso: 2, una: true, si: (m) => ya(m) && m.torneo.entras && m.conf('hinchas') >= 78,
    texto: 'Arrendamos un bus para seguirte. Somos 42 y el chofer ya se hizo hincha. ¿Nos recibes cuando lleguemos, o guardamos la voz para el partido?',
    salidas: [
      { t: 'Los espero en la puerta', da: { animo: 9, energia: -4 }, dice: 'Bajaron cantando. El último en bajar fue el chofer, y era el que mejor cantaba.' },
      { t: 'Guarden la voz', da: { estado: ['confianza', 2] }, dice: 'Viajaron seiscientos kilómetros en silencio. El primer grito se escuchó en otro club.' },
    ] },
  { id: 'encuesta', de: 'agente', cuando: 'semana', peso: 9, cada: 120, si: (m) => ya(m) && m.puesto <= 400 && m.conf('hinchas') <= 45,
    texto: 'Una radio preguntó qué siente la gente por ti. Ganó "respeto", segundo salió "¿quién?" y tercero "me cae bien su hermana". Se puede mejorar.',
    salidas: [
      { t: 'Abro un entrenamiento a todos', da: { conf: { hinchas: 15 }, xp: -2 }, dice: 'Llegaron ciento veinte. Tu hermana firmó más autógrafos que tú.' },
      { t: 'Con respeto me basta', da: { estado: ['mente', 4] }, dice: 'Es una buena palabra. Cabe en una polera y no pasa de moda.' },
    ] },
  { id: 'liga', de: 'amigo', cuando: 'semana', peso: 2, cada: 54, si: (m) => sano(m) && m.puesto > 40 && m.sem > 17 && m.sem < 33 && m.energia > 45 && m.conf('amigo') >= 62,
    texto: gira('Un club de afuera me paga por jugar su liga los domingos: público con salchichas y una banda en vivo. Les falta uno. Les dije que eras tú.', 'El club de un pueblito busca dos jugadores para su liga de los domingos. Pagan bien, y el que gana se lleva un queso del porte de una rueda.', 'Piden dos para la liga de los domingos. Juegan veinte, gritan doscientos y después hay pastel. Pagan en un sobre, al tiro.'),
    salidas: [
      { t: 'Vamos los dos', da: { plata: 1.8, energia: -9 }, dice: gira('Ganaste tu punto. La banda tocó tu himno, más o menos. Era otro himno.' , 'Ganaste el punto y el queso. Pasarlo por el aeropuerto fue más difícil que el partido.', 'Ganaste en tres sets y te obligaron a repetirte el pastel. El sobre olía a canela.')},
      { t: 'Este domingo descanso', da: { energia: 8, conf: { amigo: -4 } }, dice: gira('Llevó a otro. Volvió con plata, mostaza en la polera y una trompeta.' , 'Fue con otro. Perdieron, pero les dieron un pedazo de queso, por el viaje.', 'En la noche llegó una foto: tu amigo dormido, con la cara en un pastel.')},
    ] },
];

/** Lo que le pasa al resto mientras tu juegas. */
const EQUIPO: Carta[] = [
  { id: 'graduacion', de: 'entrenador', cuando: 'semana', una: true, peso: 2, si: (m) => sano(m) && !!m.equipo.entrenador && m.va > 8,
    texto: 'El viernes se gradúa mi hija. También parte tu gira. No te estoy pidiendo permiso. Bueno, sí: te estoy pidiendo permiso.',
    salidas: [
      { t: 'Anda. Yo viajo solo', da: { conf: { entrenador: 14 }, estado: ['dudas', 1], vuelve: { carta: 'graduacion2', entre: [6, 14] } }, dice: 'Te mandó una foto del birrete en el aire y tres páginas de instrucciones.' },
      { t: 'Te necesito conmigo', da: { estado: ['mente', 4], conf: { entrenador: -11 } }, dice: 'Vio la ceremonia en el teléfono, en la fila del aeropuerto. No habló más en todo el vuelo.' },
    ] },
  { id: 'graduacion2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !!m.equipo.entrenador,
    texto: 'Mi hija, la que se graduó, estudió estadística. En agradecimiento te hizo un informe: 40 páginas sobre tus segundos saques. Dice que lo pasó muy bien.',
    salidas: [
      { t: 'Me lo leo entero', da: { estado: ['saque', 5], energia: -5 }, dice: 'En la página 31 está todo: sacas siempre al mismo lado cuando te apuras.' },
      { t: 'Que venga y me lo cuente', da: { animo: 7, conf: { entrenador: 8 } }, dice: 'Lo explicó con aceitunas. No la interrumpí ni una vez, y eso es noticia.' },
    ] },
];

/** Los de arriba: menos plata que cuidar y mas gente mirando. */
const ARRIBA: Carta[] = [
  { id: 'rotonda', de: 'agente', cuando: 'semana', cada: 104, si: (m) => ya(m) && m.puesto <= 15,
    texto: gira('Esta semana te piden treinta entrevistas, tres portadas y la inauguración de una rotonda. Tienes tiempo para una cosa y media.', 'Para esta semana hay tres portadas, un programa de cocina y la inauguración de un puente con tu nombre. Es un puente chico. Alcanzas a una cosa y media.'),
    salidas: [
      { t: 'Las portadas', da: { plata: 1.5, fama: 0.05, energia: -7, conf: { agente: 6 } }, dice: gira('En una saliste pensativo. Estabas pensando en el almuerzo.', 'Tres portadas y tres peinados. Tu mamá compró las tres y prefiere el de antes.') },
      { t: 'La inauguración', da: { conf: { hinchas: 12 }, energia: -4 }, dice: gira('Cortaste la cinta y diste la primera vuelta. Y la segunda, porque no encontrabas la salida.', 'Cortaste la cinta y cruzaste primero. Son once pasos, y al otro lado había un kiosco.') },
      { t: 'Una siesta y media', da: { energia: 9, conf: { agente: -7 } }, dice: gira('Les dije que estabas en una reunión. Técnicamente, con la almohada.', 'Dije que estabas estudiando al próximo rival. Con los ojos cerrados se estudia mejor.') },
    ] },
  { id: 'humo', de: 'agente', cuando: 'semana', cada: 56, si: (m) => sano(m) && m.puesto <= 40 && m.energia > 30,
    texto: gira((m) => `Una exhibición al otro lado del mundo: dos noches, luces, humo de colores y ${m.us(3)}. Cae justo cuando pensabas descansar.`, (m) => `Quieren que juegues una exhibición arriba de un barco. Con red, tribuna y todo. Son ${m.us(3)} por un fin de semana que no tienes.`, (m) => `Una exhibición en la plaza de una ciudad enorme: media cancha de arcilla, media de pasto y fuegos artificiales. Pagan ${m.us(3)} y te comen el descanso.`),
    salidas: [
      { t: 'Vamos, qué más da', da: { plata: 3, energia: -14, conf: { agente: 5 } }, dice: gira('Entraste a la cancha por un túnel de humo. Saliste tosiendo, pero con plata.' , 'Cayeron catorce pelotas al agua y volvió una. Dicen que fue un delfín.', 'Derrapabas de un lado y resbalabas del otro. Los fuegos artificiales partieron antes que tú.')},
      { t: 'Mi descanso no se vende', da: { energia: 9, conf: { agente: -5 } }, dice: gira('Fue otro. Volvió rico, y anaranjado por las luces.' , 'Fue otro, y se mareó en el primer cambio de lado. Cobró igual.', 'Lo viste por la tele, desde tu sillón. Tu sillón es todo de lo mismo: cómodo.')},
    ] },
  { id: 'nestor', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 70,
    texto: 'Quieren filmarte un documental. Cámaras toda la semana: el desayuno, el entrenamiento y esa parte en que le hablas al espejo.',
    salidas: [
      { t: 'Que entren', da: { fama: 0.1, estado: ['presion', 2], conf: { agente: 6 }, vuelve: { carta: 'nestor2', entre: [14, 26] } }, dice: 'El camarógrafo se llama Néstor. Ya es de la familia. Se come tu yogur.' },
      { t: 'Mi espejo es privado', da: { estado: ['mente', 4], conf: { agente: -5 } }, dice: 'El espejo lo agradeció. Siguen conversando, sin testigos.' },
    ] },
  { id: 'nestor2', de: 'agente', cuando: 'semana', citada: true,
    texto: 'Mañana estrenan tu documental. El director quiere dejar la parte en que cantas en la ducha. Dice que "es el corazón de la obra".',
    salidas: [
      { t: 'Que quede, es arte', da: { conf: { hinchas: 13 }, animo: -4 }, dice: 'La canción ya es un éxito. Te la piden en los cambios de lado.' },
      { t: 'La ducha se va', da: { animo: 7, conf: { agente: -4 } }, dice: 'La sacaron. Néstor guardó una copia, "por su valor histórico".' },
    ] },
  { id: 'brocha', de: 'federacion', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto <= 60 && !m.pobre,
    texto: 'Con lo que cuesta una de tus giras arreglamos cuatro canchas públicas. O vienes un sábado con brocha y ayudas a pintar las líneas. Las dos me sirven.',
    salidas: [
      { t: 'Pago las cuatro', da: { plata: -2.5, conf: { hinchas: 15 }, vuelve: { carta: 'brocha2', entre: [16, 30], dato: { hice: 'pagaste' } } }, dice: 'El primer día jugaron hasta las once de la noche. Hubo que apagarles la luz.' },
      { t: 'Llevo brocha y ganas', da: { energia: -8, conf: { hinchas: 8 }, animo: 5, vuelve: { carta: 'brocha2', entre: [16, 30], dato: { hice: 'pintaste' } } }, dice: 'Te quedó una línea chueca. Los niños le pusieron tu nombre y juegan con ella.' },
    ] },
  { id: 'brocha2', de: 'federacion', cuando: 'semana', citada: true,
    texto: (m) => `En las canchas públicas que ${m.dato.hice === 'pintaste' ? 'pintaste, línea chueca incluida,' : 'pagaste'} hoy hay fila para jugar y un campeonato con tu nombre. Falta quien entregue la copa.`,
    salidas: [
      { t: 'Voy a entregarla', da: { conf: { hinchas: 13 }, energia: -7 }, dice: 'La ganó un niño con zapatillas de fútbol. Te abrazó con la copa puesta de sombrero.' },
      { t: 'Raquetas para los finalistas', da: (m) => ({ plata: -vale(m, 0.7, 700), conf: { hinchas: 8 }, animo: 3 }), dice: 'El que quedó tercero lloró tanto que al final fueron tres raquetas.' },
    ] },
  { id: 'cancha-uno', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 10 && (m.titulos > 2 || m.puesto <= 50),
    texto: 'El club quiere ponerle tu nombre a la cancha 1. Don Lalo lleva treinta años barriéndola y no ha dicho nada. Solo preguntó de qué color va a ser el letrero.',
    salidas: [
      { t: 'Que lleve mi nombre', da: { conf: { hinchas: 10, casa: -4 }, fama: 0.05 }, dice: 'Quedó lindo. Don Lalo lo limpia todas las mañanas, con el mismo paño.' },
      { t: 'Pónganle "Don Lalo"', da: (m) => ({ conf: m.equipo.entrenador ? { casa: 12 } : { entrenador: 12, casa: 4 }, animo: 8 }), dice: 'Se escondió a llorar detrás de la máquina lanzapelotas. Se escuchó igual.' },
    ] },
  { id: 'ultimo-dia', de: 'entrenador', cuando: 'semana', cada: 70, peso: 5, si: (m) => sano(m) && m.puesto <= 4,
    texto: gira((m) => `${m.puesto === 1 ? 'Eres el 1' : `Estás ${m.puesto}`} del mundo. Desde ahora todos juegan contra ti como si fuera el último día de clases. ¿Qué hacemos con eso?`, (m) => `${m.puesto === 1 ? 'Eres el 1' : `Estás ${m.puesto}`} del mundo. Ayer dos rivales te pidieron una foto antes de jugar contigo. ¿Lo gozamos un rato, o cerramos la puerta y trabajamos?`),
    salidas: [
      { t: 'Disfrutarlo, que no es eterno', da: { animo: 12 }, dice: gira('Eso es lo más difícil de entrenar, y te salió solo.' , 'Esa semana te reíste en todos los entrenamientos. Contra eso no hay jugada.')},
      { t: 'Trabajar el doble', da: { xp: 8, energia: -9 }, dice: gira('Entonces mañana a las seis. A esa hora los demás sueñan con ganarte.' , 'Cerramos con llave. A la media hora ya había dos mirando por la reja.')},
    ] },
  { id: 'ruben', de: 'entrenador', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto <= 100 && !m.pobre,
    texto: 'Podemos pagar un sparring fijo. Le pega fuerte, no se queja y trae su propia agua. O seguimos pidiendo hora en la hoja de práctica.',
    salidas: [
      { t: 'Contrátalo', da: { plata: -1.4, xp: 8, vuelve: { carta: 'ruben2', entre: [6, 14] } }, dice: 'Se llama Rubén y no habla. Una vez sonrió, pero era por el sol.' },
      { t: 'Mejor llamo a un amigo', da: { conf: { amigo: 10 }, animo: 5 }, dice: (m) => `${m.amigo} llegó tarde, sin agua y quejándose. Fue una gran semana.` },
    ] },
  { id: 'ruben2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Rubén, el sparring que contratamos, habló. Dijo una sola palabra: "codo". Lo pensé toda la noche y tiene razón: lo bajas justo al pegar.',
    salidas: [
      { t: 'Que diga otra', da: { xp: 7, energia: -6 }, dice: 'Esperaron tres días. Dijo "mejor". Casi se abrazan.' },
      { t: 'Que descanse, habló mucho', da: { animo: 10 }, dice: 'Rubén se rió. Esta vez no era por el sol.' },
    ] },
  { id: 'doble-de-riesgo', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 40 && m.va > 12,
    texto: 'Hay un tipo igual a ti firmando autógrafos en un centro comercial. Firma más lindo que tú. ¿Lo paro o le ofrezco pega?',
    salidas: [
      { t: 'Ofrécele pega en los cócteles', da: (m) => ({ energia: 10, plata: -vale(m, 0.6, 3000), vuelve: { carta: 'doble2', entre: [10, 20] } }), dice: 'Fue a tres cócteles por ti. En el último lo felicitaron por su revés.' },
      { t: 'Que pare, pero con cariño', da: { conf: { hinchas: 9 } }, dice: 'Pidió perdón y una foto contigo. Su mamá todavía no sabe a cuál enmarcar.' },
    ] },
  { id: 'doble2', de: 'agente', cuando: 'semana', citada: true,
    texto: 'Tu doble lo hizo tan bien en los cócteles que una marca lo quiere a él, no a ti. Dicen que es más simpático y que sonríe con los ojos.',
    salidas: [
      { t: 'Que firme, se lo ganó', da: { animo: 9, conf: { hinchas: 4 } }, dice: 'Te invitó a almorzar con el primer cheque. El mozo no sabía a quién pasarle la cuenta.' },
      { t: 'Que me dé una parte', da: { plata: 1.4, conf: { hinchas: -4, agente: 5 } }, dice: 'Aceptó feliz. En la foto del contrato, el que sonríe mejor es él.' },
    ] },
  { id: 'vitrina', de: 'organizador', cuando: 'semana', una: true, si: (m) => sano(m) && m.titulos > 1 && m.puesto <= 100,
    texto: 'Un museo del deporte quiere la raqueta de tu último título. Iría en una vitrina, entre una bicicleta famosa y un caballo embalsamado.',
    salidas: [
      { t: 'Se la mando', da: { conf: { hinchas: 11 }, estado: ['raquetanueva', 1], vuelve: { carta: 'vitrina2', entre: [8, 18] } }, dice: 'Quedó preciosa. El caballo la mira de reojo.' },
      { t: 'Todavía le quedan partidos', da: { estado: ['confianza', 3] }, dice: 'La raqueta no dijo nada, pero esa semana pegó mejor que nunca.' },
    ] },
  { id: 'vitrina2', de: 'organizador', cuando: 'semana', citada: true,
    texto: 'La gente se saca fotos con tu raqueta y le da la espalda al caballo embalsamado. El director del museo ahora quiere tus zapatillas. Las pidió sin lavar.',
    salidas: [
      { t: 'Se las mando con barro', da: { conf: { hinchas: 11 } }, dice: 'Las pusieron en su propia vitrina, con doble vidrio. Por el olor.' },
      { t: 'Que le devuelvan el puesto', da: { animo: 9 }, dice: 'Cambiaron el caballo de lugar. Quedó mirando a la puerta, y parece más contento.' },
    ] },
  { id: 'estatua', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 20 && (m.puesto <= 5 || m.titulos > 9),
    texto: 'En tu ciudad quieren hacerte una estatua. Mandaron la maqueta: por un lado eres tú y por el otro eres un perchero. ¿Qué les digo?',
    salidas: [
      { t: 'Que la hagan igual', da: { conf: { hinchas: 11 }, animo: -3, vuelve: { carta: 'estatua2', entre: [14, 28] } }, dice: 'La inauguraron con banda. Al segundo día alguien le colgó un abrigo.' },
      { t: 'Mejor una cancha con luz', da: { conf: { casa: 6 }, animo: 7 }, dice: 'Aceptaron. El escultor hizo los postes. Se parecen a ti.' },
    ] },
  { id: 'estatua2', de: 'agente', cuando: 'semana', citada: true,
    texto: 'Tu estatua ya es punto de encuentro: "nos vemos en el perchero". Además, un pájaro hizo nido en la raqueta y preguntan si lo sacan.',
    salidas: [
      { t: 'El nido no se toca', da: { animo: 10 }, dice: 'Nacieron tres. Al que más grita le pusieron tu apellido.' },
      { t: 'Que lo cambie un experto', da: (m) => ({ plata: -vale(m, 0.3, 900), conf: { hinchas: 12 } }), dice: 'Los expertos en nidos existen. Cobran por huevo.' },
    ] },
  { id: 'libro', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 50 && m.edad >= 25 && (m.puesto <= 100 || m.titulos > 5),
    texto: 'Una editorial quiere el libro de tu vida. El escritor ya tiene el título: "Adentro". Le falta todo lo de adentro. ¿Cuánto le cuentas?',
    salidas: [
      { t: 'Todo, con nombres', da: { plata: 2.2, conf: { casa: -7, agente: 5 }, vuelve: { carta: 'libro2', entre: [10, 20] } }, dice: 'Hablaste tres tardes. El escritor se emocionó en dos y se rió en la que no correspondía.' },
      { t: 'La mitad que se puede', da: { animo: 6, conf: { hinchas: 6 } }, dice: 'Quedó un libro corto, alegre y con las fotos muy grandes.' },
    ] },
  { id: 'libro2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: 'Leí tu libro. Encontré tres errores y los tres son sobre mí. Yo no quemé ese arroz: se quemó solo. ¿Lo van a corregir?',
    salidas: [
      { t: 'Segunda edición, corregida', da: (m) => ({ plata: -vale(m, 0.4, 4000), conf: { casa: 14 } }), dice: 'Agregaron una página que dice: "El arroz se quemó solo". Es la más citada.' },
      { t: 'Mamá, estaba negro', da: { animo: 10, conf: { casa: -3 } }, dice: 'No te habló en dos horas. Después mandó una foto de un arroz perfecto.' },
    ] },
  { id: 'mudanza', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && !m.pobre && m.puesto <= 90 && m.edad >= 19 && m.edad <= 30 && m.va > 30,
    texto: 'Vi un departamento al lado del club: es chico, es caro y puedes ir a entrenar en pantuflas. ¿Te cambias, o sigues en tu pieza de siempre?',
    salidas: [
      { t: 'Me cambio, con pantuflas', da: (m) => ({ plata: -vale(m, 2, 30000), estado: ['fresco', 6], vuelve: { carta: 'mudanza2', entre: [5, 12] } }), dice: 'Primera noche. Se te quemó el pan y nadie dijo nada. Lo extrañaste un poco.' },
      { t: 'En mi pieza se está bien', da: { conf: { casa: 12 } }, dice: 'Tu mamá golpeó la puerta para decirte que se alegraba.' },
    ] },
  { id: 'mudanza2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: 'Pasé a ver tu departamento nuevo. Tienes una cama, una raqueta y un limón en el refrigerador. Un limón. ¿Me dejas ayudar?',
    salidas: [
      { t: 'Tienes la llave, mamá', da: (m) => ({ plata: -vale(m, 0.5, 1200), conf: { casa: 14 } }), dice: 'Ahora hay cortinas, sopa y un frutero. El limón quedó arriba, de adorno.' },
      { t: 'Con el limón me basta', da: { animo: 9, conf: { casa: -4 } }, dice: 'Se fue riendo. Al otro día había dos limones y ninguna explicación.' },
    ] },
  { id: 'modelo', de: 'marca', cuando: 'semana', una: true, si: (m) => ya(m) && m.contratos.length > 0 && m.puesto <= 60,
    texto: (m) => `${m.contratos[0]} quiere sacar un modelo con tu nombre. Puedes elegir el porcentaje o el color. Las dos cosas no: ya lo intentamos una vez y salió café.`,
    salidas: [
      { t: 'El porcentaje', da: { plata: 2.4 }, dice: 'El color lo eligió el gerente. Salió café. Se vende igual, y es un misterio.' },
      { t: 'El color', da: { conf: { hinchas: 11 }, animo: 6 }, dice: 'Naranjo. Se ve desde los aviones. El sábado había doce en la tribuna.' },
    ] },
  { id: 'avion', de: 'hinchas', firma: 'La señora del 14B', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 90 && m.va > 14,
    texto: 'Hablamos dos horas en el avión y me dijiste que trabajabas "con pelotas". Mi nieto me acaba de mostrar quién eres. ¡Y yo te di consejos para el saque!',
    salidas: [
      { t: 'Los estoy usando, en serio', da: { animo: 10 }, dice: 'Te mandó dos consejos más. Uno es bueno.' },
      { t: 'Le mando entradas, con su nieto', da: (m) => ({ plata: -vale(m, 0.4, 400), conf: { hinchas: 12 } }), dice: 'Fue con el nieto y con un cartel que decía "YO LE ENSEÑÉ".' },
    ] },
];

/** Lo que solo pasa a cierta edad. */
const EDAD: Carta[] = [
  { id: 'colegio', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, peso: 2.5, si: (m) => ya(m) && m.edad <= 18,
    texto: 'Llamaron del colegio. O das los exámenes en tres semanas, o repites. Te dejé los cuadernos arriba de las raquetas, para que los veas.',
    salidas: [
      { t: 'Estudio en las noches', da: { conf: { casa: 13 }, energia: -4, vuelve: { carta: 'colegio2', entre: [4, 6], dato: { hice: 'estudiar' } } }, dice: 'Te aprendiste la Revolución francesa entre la cena y la elongación.' },
      { t: 'Este año, solo tenis', da: { xp: 5, conf: { casa: -13 }, vuelve: { carta: 'colegio2', entre: [4, 6], dato: { hice: 'tenis' } } }, dice: 'Guardó los cuadernos en una caja. No la cerró.' },
    ] },
  { id: 'colegio2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: (m) => (m.dato.hice === 'tenis' ? 'Hablé con el colegio. Te guardan el puesto y puedes dar todo a distancia, sin horario. La caja de los cuadernos sigue abierta.' : 'Llegaron las notas: ¡pasaste! En matemáticas, por un pelo. Tu profe escribió al lado: "Se nota que corre". ¿Seguimos el otro año?'),
    salidas: [
      { t: 'Sí, a distancia', da: { conf: { casa: 12 }, energia: -4 }, dice: 'Das las pruebas en los aeropuertos. Una vez te sopló una azafata.' },
      { t: 'Por ahora, la cancha', da: { xp: 5, conf: { casa: -7 } }, dice: 'Está bien. La caja no se va a ninguna parte.' },
    ] },
  { id: 'fiesta-curso', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => sano(m) && m.edad <= 18,
    texto: 'El viernes es la fiesta de tu curso. Todos preguntan si vas, o si ya eres de los que duermen a las nueve.',
    salidas: [
      { t: 'Voy, y bailo', da: { animo: 12, estado: ['maldormido', 1] }, dice: 'Bailaste como juegas: mucha pierna y poca volea. Te aplaudieron.' },
      { t: 'Duermo a las nueve', da: { estado: ['fresco', 3], animo: -6 }, dice: 'Te mandaron cincuenta fotos. En todas hay un hueco donde ibas tú.' },
    ] },
  { id: 'manejar', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, si: (m) => sano(m) && m.edad >= 17 && m.edad <= 20,
    texto: 'El domingo te enseño a manejar. El auto ya sabe y tu mamá está rezando. ¿O tienes entrenamiento?',
    salidas: [
      { t: 'Voy, y manejo yo', da: { conf: { casa: 10 }, animo: 5, vuelve: { carta: 'manejar2', entre: [4, 9] } }, dice: 'Se te apagó siete veces. A la octava, él soltó la manilla del techo.' },
      { t: 'Entreno, que el auto espere', da: { xp: 5 }, dice: 'El auto dijo que gracias.' },
    ] },
  { id: 'manejar2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'Desde ese domingo manejas bastante bien, pero siempre te vas para el lado del revés. El examen es mañana. ¿Lo das, o practicamos otra semana?',
    salidas: [
      { t: 'Lo doy mañana', da: { animo: 11 }, dice: 'Aprobado. Te devolviste a la casa manejando y él no se afirmó ni una vez.', azar: { p: 0.35, avisa: '1 de cada 3: repruebas', da: { animo: -4, conf: { casa: 4 } }, dice: 'Reprobaste por no mirar para atrás. Dice que en la cancha te pasa lo mismo.' } },
      { t: 'Otra semana, papá', da: { conf: { casa: 10 }, xp: -2 }, dice: 'Practicaron en el estacionamiento del club. Quedó un cono menos.' },
    ] },
  { id: 'cupo', de: 'federacion', cuando: 'semana', una: true, peso: 1.6, si: (m) => sano(m) && m.edad <= 22 && m.puesto > 150,
    texto: 'Tenemos un cupo en el centro de alto rendimiento: cancha, cama y comida por tres meses. La condición es que entrenes con nuestro equipo, no con el tuyo.',
    salidas: [
      { t: 'Acepto el cupo', da: { plata: 2.5, conf: { entrenador: -11 }, vuelve: { carta: 'cupo2', entre: [12, 15] } }, dice: 'Cancha perfecta, cama dura y tallarines todos los días. En tu club te desearon suerte, cortito.' },
      { t: 'Sigo con mi gente', da: { conf: { entrenador: 14 } }, dice: 'Tu entrenador no dijo nada. Al otro día llegó con pelotas nuevas.' },
    ] },
  { id: 'cupo2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Supe que se te acaba lo del centro de alto rendimiento. Tu hora de las siete sigue libre. No te estoy diciendo nada, es solo un dato.',
    salidas: [
      { t: 'A las siete estoy ahí', da: { conf: { entrenador: 14 }, animo: 5 }, dice: 'Estaba desde las seis y media, barriendo una cancha que ya estaba limpia.' },
      { t: 'Me quedo un tiempo más', da: { plata: 2, conf: { entrenador: -10 } }, dice: 'Contestó "dale". Tu hora de las siete se la dio a un niño de nueve.' },
    ] },
  { id: 'piscina', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.edad >= 17 && m.edad <= 21 && m.puesto > 300,
    texto: (m) => `Una universidad ${m.pais === 'USA' ? 'de la otra costa' : 'de afuera'} te ofrece beca completa si juegas para ellos: cuatro años, título y buffet libre. Hay que contestar el viernes.`,
    salidas: [
      { t: 'Gracias, sigo en el circuito', da: { estado: ['confianza', 4], conf: { casa: -7 } }, dice: 'Les dije que no, con mi mejor acento. Tu mamá pidió que le repitiera lo del buffet.' },
      { t: 'Pide que me guarden el cupo', da: { conf: { casa: 10 }, vuelve: { carta: 'piscina2', entre: [38, 48] } }, dice: 'Te lo guardan un año. Tu mamá ya averiguó el clima de allá.' },
    ] },
  { id: 'piscina2', de: 'agente', cuando: 'semana', citada: true,
    texto: 'Escribió la universidad: el cupo que te guardaron hace un año vence mañana. Ahora también tienen piscina.',
    salidas: [
      { t: 'Suéltalo. Esto es lo mío', da: { estado: ['confianza', 4], conf: { casa: -6 } }, dice: 'Listo. Se siente raro, ¿no? Como tirarse a la piscina, pero sin piscina.' },
      { t: 'Tomo un ramo a distancia', da: { conf: { casa: 13 }, energia: -3 }, dice: 'Economía. Primera clase: qué pasa cuando sale más plata de la que entra. Esa te la sabías.' },
    ] },
  { id: 'desayuno', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.edad >= 32,
    texto: 'La tele te ofrece comentar en las semanas que no juegas. Pagan bien y hay café. Eso sí, después la gente te cobra cada palabra.',
    salidas: [
      { t: 'Acepto el micrófono', da: { plata: 1.8, energia: -5, conf: { agente: 6 }, vuelve: { carta: 'desayuno2', entre: [4, 9] } }, dice: 'Hablaste dos horas y te quedó gustando. Dijiste "dicho esto" diecinueve veces.' },
      { t: 'Todavía juego, no comento', da: { animo: 8, conf: { entrenador: 6 } }, dice: (m) => (m.lesion ? 'Cortaste y llamaste al doctor para apurarlo. No se apuró, pero anotó las ganas.' : 'Cortaste y pediste cancha. Esa tarde le pegaste como en tu debut.') },
    ] },
  { id: 'desayuno2', de: 'amigo', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Dijiste en la tele que a mi saque "le falta desayuno". Lo vio mi familia completa. Mi mamá está haciendo huevos.',
    salidas: [
      { t: 'Perdón. Te invito a comer', da: (m) => ({ plata: -vale(m, 0.4, 70), conf: { amigo: 11 } }), dice: 'Pidió huevos.' },
      { t: 'Es verdad, y te ayudo', da: { energia: -5, xp: 4, conf: { amigo: 5 } }, dice: 'Una tarde entera de saques. Terminó con hambre, así que algo aprendió.' },
    ] },
  { id: 'foto-en-la-pieza', de: 'entrenador', cuando: 'semana', una: true, si: (m) => sano(m) && m.edad >= 31,
    texto: 'Un cabro de diecisiete quiere pelotear contigo. Dice que tenía tu foto en la pieza cuando era chico. Respira, que lo dijo con cariño.',
    salidas: [
      { t: 'Vamos a ver si me aguanta', da: { estado: ['piernas', 4], energia: -7, vuelve: { carta: 'foto-en-la-pieza2', entre: [8, 16] } }, dice: 'Aguantó. Tú también, pero necesitaste dos bebidas y una silla.' },
      { t: 'Le firmo la foto y descanso', da: { energia: 6, conf: { hinchas: 4 } }, dice: 'En la foto salías con más pelo. Cambiaron de tema al tiro.' },
    ] },
  { id: 'foto-en-la-pieza2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'El cabro que tenía tu foto en la pieza ganó su primer título. Dijo que de ti aprendió a no apurarse. Vi que te quedaste mirando la tele un buen rato.',
    salidas: [
      { t: 'Lo llamo para felicitarlo', da: { animo: 9, conf: { hinchas: 6 } }, dice: 'Contestó gritando. Atrás se escuchaba a su mamá, gritando más.' },
      { t: 'Que venga a entrenar otra vez', da: { xp: 7, energia: -7 }, dice: 'Ahora es él quien te espera, con la bebida lista y la silla puesta.' },
    ] },
  { id: 'servilleta', de: 'casa', firma: 'Tu papá', cuando: 'semana', cada: 70, si: (m) => ya(m) && m.edad >= 34,
    texto: gira('¿Has pensado qué viene después del tenis? No es por apurarte. Es que tu mamá pregunta y yo soy muy malo para mentirle.', 'Encontré tu primera raqueta en la bodega. Me llega a la rodilla. ¿Has pensado qué vas a hacer cuando guardes la última?'),
    salidas: [
      { t: 'Cuando no dé más, te aviso', da: { estado: ['confianza', 2], animo: 4 }, dice: gira('Le dije que ibas a jugar hasta los sesenta. Se persignó.' , 'Dijo que bueno. Que en la bodega hay espacio de sobra y ningún apuro.')},
      { t: 'Ayúdame a pensarlo', da: { conf: { casa: 12 }, energia: -3 }, dice: gira('Hicieron una lista y la pegaron en el refrigerador. Primer punto: "Dormir hasta las diez".' , 'Hablaron hasta tarde, con la raqueta chica arriba de la mesa. Salieron tres ideas buenas y una pésima.')},
    ] },
  { id: 'curso', de: 'federacion', cuando: 'semana', una: true, si: (m) => ya(m) && m.edad >= 33,
    texto: 'Abrimos un curso de entrenador a distancia. Es largo como un partido a cinco sets, pero todas las semanas. Hay un cupo con tu nombre.',
    salidas: [
      { t: 'Me inscribo', da: { xp: 7, energia: -7 }, dice: 'Estudiando a otros empezaste a ver lo que te hacían a ti.' },
      { t: 'Después de la última pelota', da: { conf: { entrenador: 8 }, animo: 5 }, dice: 'Te guardamos el cupo. No tiene fecha, igual que tu última pelota.' },
    ] },
  { id: 'auto-clasico', de: 'entrenador', cuando: 'semana', cada: 60, si: (m) => sano(m) && m.edad >= 32 && m.energia < 80,
    texto: gira((m) => `A los ${m.edad}, el cuerpo es como un auto clásico: precioso, pero no se saca todos los días. ¿Qué le quitamos esta semana?`, (m) => `A los ${m.edad}, el cuerpo manda un informe todas las mañanas. El de hoy traía tres reclamos y una amenaza de paro. ¿Qué le quitamos esta semana?`, (m) => `Antes te recuperabas en una noche. Ahora, a los ${m.edad}, primero hay que recuperarse de la noche. ¿Qué sacamos esta semana?`),
    salidas: [
      { t: 'El torneo', da: { casa: true, energia: 13 }, dice: gira('Quedó en el garaje, con funda. Si te acercas, ronronea.' , 'Firmaron la paz. El cuerpo exigió, además, dormir sin despertador.', 'Una semana de diario, sol y siesta. El lunes volviste silbando.')},
      { t: 'El gimnasio', da: { energia: 9, xp: -2 }, dice: gira('Las pesas preguntaron por ti. Les dije que andabas de viaje.' , 'Se fueron las pesas y quedó la cancha. El reclamo número dos sigue en estudio.', 'Cambiamos las pesas por la piscina. Había señoras con gorro de flores, y te ganaron.')},
    ] },
];

/** Lo que solo pasa cuando ya llevas anos en esto. */
const ANOS: Carta[] = [
  { id: 'lalo', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 120,
    texto: 'Don Lalo se jubila del club el viernes. Dice que no quiere despedida, que no le gustan esas cosas. Ayer se compró una corbata.',
    salidas: [
      { t: 'Despedida sorpresa, yo la pago', da: (m) => ({ plata: -vale(m, 0.7, 1800), conf: { casa: 9 }, vuelve: { carta: 'lalo2', entre: [6, 14] } }), dice: 'Se hizo el sorprendido muy mal y lloró muy bien. Barrió él mismo el papel picado.' },
      { t: 'Ese día barro yo la cancha', da: { animo: 10, energia: -5, vuelve: { carta: 'lalo2', entre: [6, 14] } }, dice: 'Llegaste a las seis. Te corrigió la forma de tomar la escoba.' },
    ] },
  { id: 'lalo2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'Don Lalo duró cuatro días jubilado. Volvió al club "de visita", con escoba y silla propia. Pregunta si te sirve de algo.',
    salidas: [
      { t: 'Que mire mi saque los jueves', da: { estado: ['saque', 5], energia: -4 }, dice: 'Mira, mastica un palito y dice "más arriba". Casi siempre tiene razón.' },
      { t: 'Silla de por vida en la tribuna', da: { conf: { casa: 8, hinchas: 5 } }, dice: 'Le pusieron su nombre. Es la única silla que alguien limpia todos los días.' },
    ] },
  { id: 'club', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, peso: 1.6, si: (m) => ya(m) && m.va > 100 && m.puesto <= 400 && !m.pobre,
    texto: 'Quieren vender el club donde aprendiste, para hacer un estacionamiento. El viernes hay reunión. Faltan firmas, ideas y alguien a quien escuchen.',
    salidas: [
      { t: 'Voy, y hablo yo', da: { conf: { hinchas: 11 }, energia: -6, vuelve: { carta: 'club2', entre: [8, 16], dato: { hice: 'hablar' } } }, dice: 'Hablaste cuatro minutos. Al final se paró a aplaudir hasta el del estacionamiento.' },
      { t: 'Compro una parte', da: { plata: -2.2, conf: { casa: 15 }, vuelve: { carta: 'club2', entre: [8, 16], dato: { hice: 'comprar' } } }, dice: 'Eres dueño de media cancha 3 y de un tercio del camarín. El tercio de la gotera.' },
    ] },
  { id: 'club2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: (m) => `El club no se vende. ${m.dato.hice === 'comprar' ? 'Con la parte que compraste alcanzó justo' : 'Después de que hablaste juntaron las firmas en dos días'}. Ahora hay noventa niños inscritos. ¿Por dónde partimos?`,
    salidas: [
      { t: 'Luces, para jugar de noche', da: (m) => ({ plata: -vale(m, 1, 25000), conf: { hinchas: 15 } }), dice: 'La primera noche nadie quiso irse. Hubo que apagarlas para que alguien cenara.' },
      { t: 'Yo les hago la primera clase', da: { conf: { hinchas: 9 }, animo: 5, energia: -6 }, dice: 'Noventa niños y un pito que no sonaba. Aprendieron dos cosas y te enseñaron una.' },
    ] },
  { id: 'guaguas', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 60 && (m.titulos >= 4 || m.puesto <= 10),
    texto: 'Fui al registro civil y este año hay catorce guaguas con tu nombre. La mamá quiere conocerlas a todas. Ya empezó a tejer.',
    salidas: [
      { t: 'Invitémoslas a la cancha', da: { conf: { hinchas: 13 }, energia: -4 }, dice: 'Fueron once. Diez durmieron y una aplaudió, o algo muy parecido.' },
      { t: 'Una polera chica para cada una', da: (m) => ({ plata: -vale(m, 0.4, 350), conf: { casa: 12 } }), dice: 'Tu mamá les bordó tu ranking en la espalda. Hay que rehacerlas todos los lunes.' },
    ] },
  { id: 'sueno', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 70,
    texto: (m) => `Soñé que eras dentista, que vivías a dos cuadras y que eras feliz. Desperté contenta, y ${m.puesto <= 200 ? 'ahí te vi en la tele' : 'me acordé de que andabas en un aeropuerto'}. ¿Te arrepientes de algo?`,
    salidas: [
      { t: 'De nada, mamá', da: { estado: ['confianza', 3] }, dice: 'Se quedó tranquila. Igual te preguntó por una muela.' },
      { t: 'Los domingos, un poco', da: { conf: { casa: 11 }, animo: 3 }, dice: 'Dijo que a los dentistas también les pasa. El domingo te llamó a la hora del almuerzo.' },
    ] },
  { id: 'caminata', de: 'casa', firma: 'Tu papá', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 55,
    texto: 'Fui al doctor. Estoy bien, pero me mandó a caminar todos los días, y caminar solo es más fome que ver secarse la pintura. ¿Caminamos por teléfono?',
    salidas: [
      { t: 'Media hora, todos los días', da: { conf: { casa: 14 }, xp: -2, vuelve: { carta: 'caminata2', entre: [6, 14] } }, dice: 'Caminaron por dos ciudades distintas y conversaron como si fuera la misma.' },
      { t: 'Te regalo una trotadora', da: (m) => ({ plata: -vale(m, 0.6, 2000), conf: { casa: 7 } }), dice: 'Quedó perfecta en el living. La usa tu mamá, para mirar la teleserie.' },
    ] },
  { id: 'caminata2', de: 'casa', firma: 'Tu papá', cuando: 'semana', citada: true,
    texto: 'Desde que caminamos por teléfono bajé cuatro kilos y subí el cerro completo. El doctor preguntó quién es mi entrenador. Le dije que eres tú.',
    salidas: [
      { t: 'Subamos juntos el domingo', da: { conf: { casa: 13 }, animo: 5, energia: -6 }, dice: 'Llegaste segundo. Te esperó arriba, con cara de que no era una carrera.' },
      { t: 'Sigamos por teléfono', da: { conf: { casa: 6 }, xp: 2 }, dice: 'Ahora te manda fotos desde el mirador. En todas sale medio dedo y la ciudad entera.' },
    ] },
  { id: 'diccionario', de: 'amigo', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 90,
    texto: 'Llevamos años viajando y sabemos decir "perdón, ¿dónde está la cancha?" en trece idiomas. Hagamos un diccionario para tenistas perdidos.',
    salidas: [
      { t: 'Hagámoslo y a venderlo', da: { plata: 1.6, energia: -6, vuelve: { carta: 'diccionario2', entre: [10, 20] } }, dice: 'Salió en dos meses. La palabra más buscada es "lavandería".' },
      { t: 'Buena idea. Hazlo tú', da: { conf: { amigo: 11 } }, dice: 'Va en la letra B. La B resultó ser larguísima.' },
    ] },
  { id: 'diccionario2', de: 'amigo', cuando: 'semana', citada: true,
    texto: 'El diccionario que hicimos va en la segunda edición, pero hay un error: donde dice "toalla" pusimos otra cosa. En ciertos países es grave.',
    salidas: [
      { t: 'Lo corregimos al tiro', da: (m) => ({ plata: -vale(m, 0.3, 2500), conf: { amigo: 12 } }), dice: 'Quedó impecable. Un juez de silla pidió la versión antigua, de recuerdo.' },
      { t: 'Se queda, ya es leyenda', da: { conf: { hinchas: 11 } }, dice: 'Ahora en los torneos piden "la otra cosa", y les llevan una toalla.' },
    ] },
  { id: 'carta-antigua', de: 'mental', cuando: 'semana', una: true, peso: 1.6, si: (m) => ya(m) && !!m.equipo.mental && m.va > 100,
    texto: 'Escríbele una carta a quien eras el primer día. Después decides: la guardas, o se la lees en voz alta a los que recién parten.',
    salidas: [
      { t: 'La guardo en el bolso', da: { estado: ['mente', 5] }, dice: 'Quedó entre las cuerdas. Hay días en que pesa y días en que empuja.' },
      { t: 'Se la leo a los que parten', da: { conf: { hinchas: 12 }, animo: 4, energia: -3 }, dice: 'Te tembló la voz en la parte de los buses. Una niña pidió copia.' },
    ] },
  { id: 'cambiar-todo', de: 'entrenador', cuando: 'semana', cada: 130, si: (m) => sano(m) && m.va > 90 && m.energia > 40,
    texto: gira(
      'Llevamos mucho tiempo haciendo lo mismo. Ya te sabes mis ejercicios, mis chistes y mi almuerzo. ¿Cambiamos todo, o solo la música?',
      'Hoy terminaste seis frases mías antes que yo. Hasta la del saque. ¿Cambiamos el entrenamiento entero, o partimos por la música?',
    ),
    salidas: [
      { t: 'Cambiemos todo', da: { xp: 8, energia: -9 }, dice: gira('Horarios raros y ejercicios con nombre de postre. Terminaste cansado y muy despierto.', 'Partieron por el final y terminaron saludándose. No reconociste ni el calentamiento.') },
      { t: 'Solo la música', da: { animo: 8, conf: { entrenador: 5 } }, dice: gira('Puso cumbia. No está claro si juegas mejor, pero el club entero llega más temprano.', 'Puso boleros. Entrenaste lo mismo de siempre, con bastante más sentimiento.') },
    ] },
  { id: 'recogepelotas', de: 'organizador', cuando: 'semana', una: true, si: (m) => sano(m) && m.va > 80,
    texto: 'El jefe de los recogepelotas cumple veinte años corriendo detrás de las pelotas de todos. Pide un regalo: jugar un punto contigo. Uno solo.',
    salidas: [
      { t: 'Un punto, y en serio', da: { animo: 11 }, dice: 'Te lo ganó. Pidió que no hubiera revancha, para quedar así para siempre.' },
      { t: 'Que juegue él y yo recojo', da: { conf: { hinchas: 13 }, energia: -4 }, dice: 'Te gritó tres veces por lento. Lo venía esperando hace veinte años.' },
    ] },
  { id: 'videojuego', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 120 && m.va > 40,
    texto: (m) => `Vas a salir en un videojuego de tenis. Mandaron una prueba: corres igualito, pero tienes las cejas de otra persona y menos ${m.fuerte} que en la vida real.`,
    salidas: [
      { t: 'Que me suban ese golpe', da: (m) => ({ estado: [GOLPE(m.fuerte), 5] }), dice: 'Te subieron dos puntos. En la cancha no cambia nada, pero ahora te lo crees.' },
      { t: 'Paguen, y dejen las cejas', da: { plata: 2 }, dice: 'Todos te eligen. Dicen que es por las cejas.' },
    ] },
  { id: 'cuenta-telefono', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 24,
    texto: 'Llegó la cuenta del teléfono: novecientos minutos en un mes. Ochocientos son con tu mamá. Los otros cien son tratando de cortar con tu mamá.',
    salidas: [
      { t: 'Se paga sin reclamar', da: (m) => ({ plata: -vale(m, 0.4, 280), conf: { casa: 12 } }), dice: 'Se enteró y te llamó para darte las gracias. Fueron cuarenta minutos.' },
      { t: 'Le enseño la videollamada', da: { animo: 9 }, dice: 'Aprendió al tiro. Le ves solo la frente, pero en alta definición.' },
    ] },
  { id: 'titulo-amigo', de: 'amigo', cuando: 'semana', una: true, peso: 1.6, si: (m) => ya(m) && m.va > 45,
    texto: 'Gané un título. Chiquito, en un club con siete personas en la tribuna, y una era el del quiosco. Quería que lo supieras tú primero.',
    salidas: [
      { t: 'Dejo todo y celebramos', da: { conf: { amigo: 15 }, animo: 5, energia: -7 }, dice: 'Cenaron con la copa en la mesa. El mozo le puso servilletas adentro, y ahí se quedaron.' },
      { t: 'Mándame el último punto', da: { conf: { amigo: 5 }, xp: 3 }, dice: 'Lo viste hasta aprendértelo. Fue un revés temblando entero, y cayó adentro.' },
    ] },
  { id: 'abeja', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && m.puesto <= 200 && m.va > 24,
    texto: 'La abuela dio una entrevista sin avisarle a nadie. Contó lo del disfraz de abeja. También tenía la foto.',
    salidas: [
      { t: 'Que cuente todo lo que quiera', da: { conf: { hinchas: 13 }, animo: -4 }, dice: 'En tu entrenamiento aparecieron seis abejas. Una era un señor de bigote.' },
      { t: 'Flores para ella, y silencio', da: (m) => ({ plata: -vale(m, 0.3, 90), conf: { casa: 10 } }), dice: 'Le encantaron las flores. Lo del silencio dijo que lo iba a conversar con la radio.' },
    ] },
  { id: 'prima', de: 'agente', cuando: 'semana', una: true, si: (m) => sano(m) && m.puesto <= 250 && m.va > 50,
    texto: 'Apareció algo que escribiste a los trece años: "Algún día le voy a ganar a todo el mundo, menos a mi prima". Se hizo famoso. ¿Qué decimos?',
    salidas: [
      { t: 'Que juguemos, entonces', da: { conf: { hinchas: 11 }, energia: -5, vuelve: { carta: 'prima2', entre: [8, 18] } }, dice: 'Fue medio barrio. Te ganó 7-5 y te palmoteó la cabeza.' },
      { t: 'Que sigue siendo verdad', da: { conf: { casa: 8 }, animo: 5 }, dice: 'Tu prima lo mandó a imprimir en una polera. La usa para ir a comprar.' },
    ] },
  { id: 'prima2', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Desde que te ganó, tu prima lleva cuatro entrevistas y un auspicio de zapatillas. Ofrece revancha, pero en su cancha y con sus pelotas.',
    salidas: [
      { t: 'Acepto las condiciones', da: { conf: { hinchas: 12 }, animo: 7, energia: -5 }, dice: 'Perdiste otra vez. El mundo está en orden.' },
      { t: 'Que me entrene ella un día', da: { xp: 5, energia: -7 }, dice: 'Te hizo correr hasta que pediste agua. Dice que a los trece eras igual.' },
    ] },
  { id: 'patio', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => sano(m) && m.va > 60 && m.puesto <= 300 && !m.pobre,
    texto: 'El papá pintó una cancha en el patio. Es la mitad de grande, la red es una sábana y el cuadro de saque pasa por la cocina.',
    salidas: [
      { t: 'Voy a estrenarla', da: { animo: 10, conf: { casa: 7 }, energia: -6 }, dice: 'Ganó tu papá, que conoce la cancha. Hubo dos aces contra el refrigerador.' },
      { t: 'Busquen terreno, la hago de verdad', da: { plata: -2, conf: { casa: 15 }, animo: 5 }, dice: 'Midió la grande y estaba perfecta. Igual sigue jugando en la de la sábana.' },
    ] },
  { id: 'pasaporte', de: 'agente', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 85,
    texto: 'Se te acabaron las páginas del pasaporte. Hay que hacer otro, con otra foto. En la anterior pareces tu propio hijo.',
    salidas: [
      { t: 'Hago la fila como todos', da: { conf: { hinchas: 11 }, energia: -4 }, dice: 'Tres horas y treinta autógrafos. Saliste con los ojos cerrados y ya no se puede cambiar.' },
      { t: 'Pago el trámite rápido', da: (m) => ({ plata: -vale(m, 0.4, 250), animo: 8 }), dice: 'Diez minutos. En la foto nueva pareces tu propio abogado.' },
    ] },
  { id: 'vacaciones', de: 'entrenador', cuando: 'semana', una: true, peso: 1.6, si: (m) => ya(m) && !!m.equipo.entrenador && m.va > 70 && !m.pobre,
    texto: 'En mi casa dicen que paso más tiempo contigo que con ellos. Tienen razón, y tienen las fechas anotadas. ¿Me das dos semanas?',
    salidas: [
      { t: 'Las que necesites', da: { conf: { entrenador: 14 }, estado: ['dudas', 1] }, dice: 'Volvió con la nariz pelada por el sol y tres ideas nuevas. La nariz se arregló en dos días.' },
      { t: 'Que vengan ellos a la gira', da: (m) => ({ plata: -vale(m, 1.2, 9000), conf: { entrenador: 9 }, animo: 3 }), dice: 'Vieron dos partidos y te corrigieron el resto. Ahora tienes cuatro entrenadores.' },
    ] },
];

/** Cuando el cuerpo obliga a parar, y cuando se acaba de ganar algo. */
const PAUSA: Carta[] = [
  { id: 'teleserie', de: 'casa', firma: 'Tu hermana', cuando: 'semana', peso: 5, cada: 54, si: (m) => ya(m) && !!m.lesion,
    texto: gira('Llevas días en el sillón y ya opinas de los personajes de la teleserie. Me preocupa, porque tienes razón. ¿Hacemos algo?', 'Llevas tantos días en el sillón que ya tiene tu forma. Ayer le pusiste nombre a una planta. ¿Hacemos algo?', 'Desde que estás lesionado ordenaste la casa tres veces. La última, las cucharas quedaron por estatura. Hagamos algo, te lo pido.'),
    salidas: [
      { t: 'Enséñame a cocinar', da: { conf: { casa: 9 }, animo: 8 }, dice: gira('Quemaste agua, que no es fácil. El segundo intento fue arroz.' , 'Hiciste un queque. Quedó plano como cancha, pero la planta no se ha quejado.', 'Aprendiste a hacer empanadas. Las cucharas ya no te necesitan.')},
      { t: 'Al gimnasio, con cuidado', da: { xp: 5, animo: -3 }, dice: gira('Levantaste dos kilos con cara de doscientos. Todo suma.' , 'Trabajaste solo el lado que no duele. Ese lado anda muy creído.', 'Elástico, pelota grande y paciencia. El profe te dice "campeón" y te cuenta mal las series.')},
    ] },
  { id: 'desde-arriba', de: 'entrenador', cuando: 'semana', peso: 5, cada: 54, si: (m) => ya(m) && !!m.lesion,
    texto: gira((m) => `Con ${min(m.lesion ?? 'esa lesión')} no se juega, pero se mira. Ven conmigo a la tribuna: desde arriba se ven cosas que abajo pasan muy rápido.`, 'Ya que no puedes correr, ven conmigo al torneo de los menores. Los niños todavía hacen cosas que nadie les ha prohibido. Se aprende harto.', 'Tengo dos sillas, un termo y un partido entre dos que te van a tocar algún día. Mirar también es entrenar, pero sin ducha.'),
    salidas: [
      { t: 'Voy, y llevo libreta', da: { estado: ['resto', 6], energia: -3 }, dice: gira('Anotaste tres cosas. La tercera era el precio de los sándwiches.' , 'Anotaste dos ideas y el nombre de una niña que te va a quitar el puesto en diez años.', 'Descubriste que los dos restan igual cuando están nerviosos. Eso vale oro, y cabía en media hoja.')},
      { t: 'Mirar sin jugar me duele más', da: { energia: 7, animo: 4 }, dice: gira('Se entiende. Te mandé los resultados y nada más.' , 'No fuiste. Un niño te mandó un dibujo de la copa, por si querías verla.', 'Te quedaste en la casa, y está bien. El termo me lo tomé yo.')},
    ] },
  { id: 'espia', de: 'amigo', cuando: 'semana', peso: 4, cada: 70, si: (m) => ya(m) && !!m.lesion,
    texto: gira('Me salió el cuadro de mi vida y no tengo con quién comentarlo. Tú estás parado y tienes buen ojo. ¿Me estudias a los rivales?', 'Juego contra uno que no conozco y tú estás en la casa mirando el techo. ¿Sigues con el techo, o me miras un video y me cuentas?'),
    salidas: [
      { t: 'Soy tu espía', da: { conf: { amigo: 12 }, energia: -4, vuelve: { carta: 'espia2', entre: [6, 14] } }, dice: gira('Le mandaste un informe de ocho páginas. Leyó el título y ganó.' , 'Le dijiste "sácale al cuerpo". Ganó, y ahora le saca al cuerpo hasta al cartero.')},
      { t: 'Necesito apagar todo', da: { animo: 8, conf: { amigo: -3 } }, dice: gira('Fuiste al cine a ver una película sin ninguna pelota.' , 'El techo tiene una mancha con forma de isla. Le pusiste nombre y dormiste como nunca.')},
    ] },
  { id: 'espia2', de: 'amigo', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: 'Cuando estabas lesionado me estudiaste a los rivales y gané dos partidos. Te debo una. ¿Te hago yo el informe a ti, o te sirvo de sparring toda la semana?',
    salidas: [
      { t: 'Quiero mi informe', da: { estado: ['resto', 6] }, dice: 'Eran tres páginas. Dos eran dibujos, pero muy exactos.' },
      { t: 'Sparring, y sin quejarte', da: { xp: 7, energia: -7 }, dice: 'Se quejó desde el lunes, sin parar un minuto. Pero no faltó ni un día.' },
    ] },
  { id: 'yeso', de: 'nino', firma: 'Emilia', cuando: 'semana', una: true, peso: 5, si: (m) => ya(m) && !!m.lesion,
    texto: 'Supe que estás lesionado, así que te hice una venda de papel. Tiene dinosaurios, porque los dinosaurios nunca se lesionaban. ¿Te la llevo?',
    salidas: [
      { t: 'Ven y me la pones tú', da: { conf: { hinchas: 13 }, energia: -4 }, dice: 'Te vendó hasta la parte sana. Dijo que era por prevención.' },
      { t: 'Mándamela para el bolso', da: { animo: 9 }, dice: 'La pegaste por fuera. En los aeropuertos te preguntan más por los dinosaurios que por ti.' },
    ] },
  { id: 'radio', de: 'agente', cuando: 'semana', una: true, peso: 5, si: (m) => ya(m) && !!m.lesion,
    texto: 'Una radio necesita comentarista esta semana y tú estás parado. Pagan bien. La única regla es no decir "esa yo la metía".',
    salidas: [
      { t: 'Acepto, con la regla', da: { plata: 1.4, conf: { amigo: -4 } }, dice: 'Lo dijiste doce veces. Una fue por una pelota de tu amigo, y te estaba escuchando.' },
      { t: 'Prefiero recuperarme callado', da: { energia: 9 }, dice: 'Escuchaste la transmisión en la cama. Hubo una que sí la metías, la verdad.' },
    ] },
  { id: 'rompecabezas', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, peso: 5, si: (m) => ya(m) && !!m.lesion,
    texto: 'Te compré un rompecabezas de dos mil piezas, para que pase más rápido. Es una cancha de arcilla vista desde arriba. O sea, todo naranjo. ¿Lo armamos?',
    salidas: [
      { t: 'Armémoslo juntos', da: { conf: { casa: 11 }, animo: 6 }, dice: 'Nueve tardes. Faltaba una pieza y apareció pegada en la suela de tu papá.' },
      { t: 'Mejor miro partidos viejos', da: { xp: 6, conf: { casa: -4 } }, dice: 'Viste cuarenta horas de tenis antiguo. El borde lo armé yo sola, que es lo difícil.' },
    ] },
  { id: 'silla', de: 'entrenador', cuando: 'semana', una: true, peso: 9, si: (m) => ya(m) && /tobillo|rodilla|pie/i.test(m.lesion ?? ''),
    texto: 'Sentado también se entrena: tú en una silla, al lado de la red, y yo tirándote pelotas. Va a mirar todo el club. Alguno se va a reír.',
    salidas: [
      { t: 'Trae la silla', da: { estado: ['volea', 5], animo: -4 }, dice: 'Al tercer día ya nadie se reía. Al cuarto había fila para usar la silla.' },
      { t: 'Que se rían de otro', da: { energia: 9 }, dice: 'Descansaste de verdad. La silla sigue al lado de la red, por si cambias de idea.' },
    ] },
  { id: 'cuentas', de: 'entrenador', cuando: 'semana', cada: 150, peso: 1.6, si: (m) => ya(m) && m.va > 130 && m.ganados > 20,
    texto: gira(
      (m) => `Saqué cuentas: desde que llevo esta libreta, ganaste ${m.ganados} partidos, perdiste ${m.perdidos} y dejaste un cargador en cada hotel. ¿Qué anoto abajo, de conclusión?`,
      (m) => `Se me acabó la libreta donde anoto tus partidos. Van ${m.ganados} ganados, ${m.perdidos} perdidos y una mancha de café. ¿Qué pongo en la última línea?`,
    ),
    salidas: [
      { t: 'Que esto recién empieza', da: { estado: ['confianza', 4] }, dice: gira('Lo anotó y dio vuelta la hoja. La siguiente está en blanco, y es bastante grande.', 'Compró otra libreta, más gorda. El vendedor preguntó si era para un libro.') },
      { t: 'Que valió cada bus', da: { animo: 12 }, dice: gira('Se quedaron un rato callados, mirando cómo regaban la cancha. Alguien tenía que cerrar el club.', 'La guardaste tú. Un día la abres en cualquier hoja y te acuerdas de todo, hasta del bus.') },
    ] },
  { id: 'bronceado', de: 'entrenador', cuando: 'semana', peso: 5, cada: 30, si: (m) => sano(m) && !!m.ultimo?.gane && m.ultimo.falta === 0 && m.ultimo.hace <= 2 && m.energia < 82,
    texto: gira((m) => `Ganaste ${el(m.ultimo?.torneo ?? 'el torneo')} y ya preguntas por el próximo. Tu cuerpo todavía está allá, celebrando. ¿Lo esperamos?`, (m) => `Todavía te sale confeti ${del(m.ultimo?.torneo ?? 'el torneo')} del bolso. ¿Paramos una semana a sacarlo con calma, o seguimos con confeti y todo?`),
    salidas: [
      { t: 'Una semana, y seguimos', da: { casa: true, energia: 13 }, dice: gira('Tu cuerpo llegó tres días después, bronceado. Ya podemos seguir.' , 'Los sacaron uno por uno. Eran ciento seis papelitos y un chicle.')},
      { t: 'Sigo, que estoy volando', da: { estado: ['confianza', 5], energia: -8 }, dice: gira('Volemos, entonces. Pero yo llevo el paracaídas.' , 'Fuiste dejando papelitos por todo el aeropuerto. Una niña los iba juntando.')},
    ] },
  { id: 'florero', de: 'casa', firma: 'Tu mamá', cuando: 'semana', una: true, peso: 9, si: (m) => ya(m) && !!m.ultimo?.gane && m.ultimo.falta === 0 && m.ultimo.hace <= 3 && chico(m.ultimo),
    texto: (m) => `Llegó la copa ${del(m.ultimo?.torneo ?? 'el torneo')}. Es linda, pero parece florero, así que le puse claveles. ¿La dejo acá o la lleva tu papá al club?`,
    salidas: [
      { t: 'En el living, con claveles', da: { conf: { casa: 11 }, animo: 3 }, dice: 'Le puso una vela a cada lado. Parece que esperara visitas.' },
      { t: 'Al club, que la vean los niños', da: { conf: { hinchas: 11 } }, dice: 'Quedó al lado del extintor. Los niños preguntan cuál de los dos es el premio.' },
    ] },
];

/** Recien llegado a un torneo: donde se duerme, con quien se practica, que se come. */
const grande = (m: Mundo) => ['slam', 'mil', 'quinientos'].includes(m.juegas?.cat ?? ''), calor = (t: Cita, sem: number) => (['S', 'O'].includes(zonaDe(t.pais)) ? sem < 10 : sem > 23 && sem < 37);
const LLEGADA: Carta[] = [
  { id: 'hoja', de: 'entrenador', cuando: 'llegada', cada: 70, si: (m) => !!m.juegas && m.puesto > (chico(m.juegas) ? 350 : 25),
    texto: (m) => `En la hoja de práctica quedan dos huecos: uno con el primer sembrado, que pega como si le debieran plata, y otro con ${m.amigo}, que trae galletas. ¿Dónde te anoto?`,
    salidas: [
      { t: 'Con el primer sembrado', da: { xp: 8, energia: -7 }, dice: 'Volviste sin aire y con una idea nueva. La idea ya se te olvidó. El aire todavía no vuelve.', azar: { p: 0.35, avisa: '1 de cada 3: le cambian la hora y no llega', da: { xp: 2, animo: -3 }, dice: 'Le cambiaron la hora y nadie te avisó. Peloteaste contra la reja, que devuelve cuando quiere.' } },
      { t: 'Con el de las galletas', da: { conf: { amigo: 7 }, animo: 6 }, dice: 'Una hora de tenis y hora y media de galletas. Quedaron migas hasta en la red.' },
    ] },
  { id: 'pijama', de: 'amigo', cuando: 'llegada', cada: 120, si: (m) => !!m.juegas && !m.juegas.local,
    texto: gira('Tu maleta se fue a otra ciudad. Te quedan las raquetas y lo que llevas puesto, que es un pijama. Tengo ropa limpia para prestarte. Ya, tengo ropa.', 'Te cambiaron el bolso en el aeropuerto: el tuyo anda en otra ciudad y este viene lleno de partituras. ¿Compramos ropa, o te presto de la mía?'),
    salidas: [
      { t: 'Compro todo nuevo', da: (m) => ({ plata: -vale(m, 0.7, 1500), estado: ['mente', 2] }), dice: gira('Entraste a la cancha con olor a tienda. La maleta llegó el domingo, con un sello de un país que no conoces.' , 'Ropa nueva de pies a cabeza. El dueño de las partituras era director de orquesta, y ahora te sigue.')},
      { t: 'Pásame lo tuyo', da: { conf: { amigo: 9 }, animo: -5 }, dice: gira('Su polera te llega al ombligo. En las fotos pareces tu hermano chico.' , 'Practicaste con una polera que dice "Primer Festival de la Cebolla". Todos preguntan cuándo es el segundo.')},
    ] },
  { id: 'loro', de: 'organizador', cuando: 'llegada', una: true, peso: 1.6, si: (m) => chico(m.juegas),
    texto: 'Te puedo ubicar con una familia de acá: tres niños, un loro y muchas preguntas. O está el hotel, que es caro y no tiene ninguna de esas cosas.',
    salidas: [
      { t: 'La familia, con loro y todo', da: (m) => ({ plata: vale(m, 0.6, 1400), estado: ['maldormido', 1], vuelve: { carta: 'loro2', entre: [6, 14], dato: { ciudad: ciudad(aqui(m)) } } }), dice: 'Al amanecer el loro gritó "¡quince, cero!". Los niños lo tienen bien entrenado.' },
      { t: 'El hotel', da: (m) => ({ plata: -vale(m, 0.5, 1400), estado: ['fresco', 1] }), dice: 'Silencio total. A los veinte minutos ya echabas de menos el ruido.' },
    ] },
  { id: 'loro2', de: 'hinchas', firma: 'La familia del loro', cuando: 'semana', citada: true,
    texto: (m) => `El loro de ${m.dato.ciudad} aprendió a decir tu apellido. También aprendió "¡mala!", con tu misma voz. ¿Nos mandas un saludo para los 90 años de la abuela?`,
    salidas: [
      { t: 'Les canto por video', da: { animo: 7, conf: { hinchas: 5 }, energia: -3 }, dice: 'La abuela lloró. El loro te corrigió la letra.' },
      { t: 'Los invito a mi próximo torneo', da: (m) => ({ plata: -vale(m, 0.6, 5000), conf: { hinchas: 13 } }), dice: 'Fueron siete, contando al loro. Entró con credencial.' },
    ] },
  { id: 'colchon', de: 'amigo', cuando: 'llegada', cada: 110, si: (m) => chico(m.juegas),
    texto: 'Quedaba una sola pieza. Hay un colchón bueno y otro que es más bien la idea de un colchón. ¿Lo definimos a cachipún?',
    salidas: [
      { t: 'Cachipún, y el que pierde calla', da: { estado: ['fresco', 1], conf: { amigo: -3 } }, dice: 'Sacaste piedra y dormiste como piedra. Al otro lado de la pieza crujía la idea.', azar: { p: 0.5, avisa: 'La mitad de las veces te toca el malo', da: { estado: ['maldormido', 1], animo: 4 }, dice: 'Sacaste tijera. Dormiste arriba de la idea y te reíste hasta las tres.' } },
      { t: 'Quédate tú con el bueno', da: { conf: { amigo: 11 }, estado: ['maldormido', 1] }, dice: 'Durmió la noche entera. Te lo agradeció con un café y un masaje mal hecho.' },
    ] },
  { id: 'dobles', de: 'amigo', cuando: 'llegada', cada: 70, peso: 1.4, si: (m) => !!m.juegas && m.energia > 45,
    texto: gira('Mi pareja de dobles se enamoró y se fue a otra ciudad. Me quedó su bolso, que volea mejor que él, pero no me lo dejan inscribir. ¿Juegas conmigo?', 'Las inscripciones de dobles cierran en diez minutos y mi pareja está en urgencias: se tragó una aceituna con cuesco. Está bien, pero no para volear. ¿Juegas tú?', 'Necesito una pareja de dobles que no se enoje cuando la tiro afuera. Pensé en ti. Antes pensé en otros tres, pero dijeron que no.'),
    salidas: [
      { t: 'Juego contigo', da: { conf: { amigo: 11 }, estado: ['volea', 3], energia: -9, plata: 0.4 }, dice: gira('Perdieron por poquito. Hubo un punto en que se cruzaron los dos y salió perfecto. No lo han vuelto a lograr.' , 'Perdieron en el último tiebreak. Tu compañero celebró dos puntos que eran de los otros.', 'La tiró afuera doce veces y no te enojaste ninguna. Ganaron un set, y fue el más divertido del año.')},
      { t: 'Esta vez, solo singles', da: (m) => ({ estado: ['fresco', 2], conf: { amigo: -5 }, vuelve: { carta: 'dobles2', entre: [3, 10], dato: { torneo: el(aqui(m).nombre) } } }), dice: gira('Jugó con un juez de línea. Perdieron, pero nadie les discutió un solo pique.' , 'Jugó con uno que conoció en el ascensor. Se entendieron por señas y casi ganan.', 'Se consiguió a un junior de dieciséis. Fue el junior el que lo retó a él.')},
    ] },
  { id: 'dobles2', de: 'amigo', cuando: 'llegada', citada: true, si: (m) => !!m.juegas,
    texto: gira((m) => `En ${m.dato.torneo} me dejaste sin dobles. Hoy falta uno otra vez. Mira qué casualidad. Y mira mi cara.`, (m) => `Falta uno para el dobles. Lo que pasó en ${m.dato.torneo} no lo voy a mencionar. No lo voy a mencionar, pero me acuerdo.`),
    salidas: [
      { t: 'Ya, hoy sí', da: { conf: { amigo: 13 }, estado: ['volea', 2], energia: -8 }, dice: gira('Ganaron el primero. Gritó tanto que los hicieron callar desde la biblioteca de al lado.', 'Perdieron en el desempate, muertos de la risa. Ya está buscando quién falte la próxima semana.') },
      { t: 'Tampoco. Te invito a comer', da: (m) => ({ plata: -vale(m, 0.4, 70), estado: ['fresco', 1], conf: { amigo: 3 } }), dice: gira('Pidió lo más caro de la carta, con cara de haber ganado el dobles.', 'Aceptó antes de que terminaras la frase. Al postre ya habían ganado tres dobles de mentira.') },
    ] },
  { id: 'entradas', de: 'casa', firma: 'Tu mamá', cuando: 'llegada', cada: 54, peso: 2.4, si: (m) => !!m.juegas?.local && !chico(m.juegas),
    texto: gira('Juegas en tu país y ya me pidieron 23 entradas. El torneo te da cuatro. Tu tía dice que con estar de pie se conforma. Tu tía miente.', 'Juegas en tu país y ya tengo lista de espera: 31 personas, y una es el gásfiter. El torneo te da cuatro entradas. Tu tía quiere una. Tu tía siempre quiere una.'),
    salidas: [
      { t: 'Compro las que faltan', da: (m) => ({ plata: -vale(m, 0.9, 3500), conf: { casa: 12 }, estado: ['presion', 1], vuelve: { carta: 'entradas2', entre: [5, 12], dato: { torneo: el(aqui(m).nombre), hice: 'compre' } } }), dice: gira('Ocuparon una fila entera. Cuando te toca sacar se callan todos, menos uno.' , 'Media tribuna tiene tu apellido. El gásfiter llevó corneta, y la sabe usar.')},
      { t: 'Cuatro son cuatro, mamá', da: (m) => ({ conf: { casa: -7 }, estado: ['mente', 2], vuelve: { carta: 'entradas2', entre: [5, 12], dato: { torneo: el(aqui(m).nombre), hice: 'cuatro' } } }), dice: gira('Las sortearon en el almuerzo. Hubo acusaciones de trampa y un postre en el suelo.' , 'Se definió con papelitos en una olla. Salió el gásfiter. Tu tía pidió repetirlo.')},
    ] },
  { id: 'entradas2', de: 'casa', firma: 'Tu mamá', cuando: 'semana', citada: true,
    texto: (m) => (m.dato.hice === 'cuatro' ? `Tu tía todavía cuenta que no hubo entrada para ella en ${m.dato.torneo}. Ayer lo contó en un bautizo. En el bautizo de otra familia.` : `Tu tía quedó detrás de una columna en ${m.dato.torneo}. Dice que de la cintura para abajo jugaste precioso. ¿Qué le digo?`),
    salidas: [
      { t: 'La próxima, en primera fila', da: (m) => ({ plata: -vale(m, 0.5, 450), conf: { casa: 11 } }), dice: 'Ya compró sombrero para la ocasión. Nadie va a ver nada detrás de ella.' },
      { t: 'La saludo por la tele', da: { conf: { casa: 5, hinchas: 5 }, animo: 3 }, dice: 'Grabó la pantalla y se la mandó a todo el barrio. Para grabar la tele, se peinó.' },
    ] },
  { id: 'piano', de: 'organizador', cuando: 'llegada', una: true, peso: 2, si: (m) => grande(m) && m.puesto <= 12,
    texto: (m) => `Por tu ranking te toca la suite del último piso. Tiene piano, dos baños y una vista que distrae. ${m.amigo} duerme en un sillón del segundo.`,
    salidas: [
      { t: 'Me quedo con el piano', da: { estado: ['fresco', 2], conf: { amigo: -6 } }, dice: 'Tocaste con un dedo la única canción que te sabes. Cuatro veces.' },
      { t: 'Que suba y se quede acá', da: { conf: { amigo: 13 }, estado: ['maldormido', 1] }, dice: 'Resultó que toca piano. Resultó que toca de noche.' },
    ] },
  { id: 'camarin', de: 'organizador', cuando: 'llegada', cada: 110, si: (m) => ['slam', 'mil'].includes(m.juegas?.cat ?? '') && m.puesto <= 32,
    texto: gira((m) => `Te toca el camarín de los sembrados: sillones, silencio y fruta cortada en cubitos. ${m.amigo} y los demás están en el otro, contando chistes malos.`, (m) => `Por ser sembrado te toca el comedor chico: mantel, postre y un señor que te corre la silla. ${m.amigo} y los demás hacen fila en el otro, con bandeja.`),
    salidas: [
      { t: 'Aquí se está tranquilo', da: { estado: ['fresco', 2], conf: { amigo: -4 } }, dice: gira('Nadie habló en dos horas. Alguien masticó un cubito de piña y todos lo miraron.', 'Almorzaste con mantel y sin ruido. El señor de la silla te deseó suerte en tres idiomas.') },
      { t: 'Me voy con los demás', da: { conf: { amigo: 8 }, animo: 7, energia: -4 }, dice: gira('Contaron tres veces el del tenista y la gallina. A la tercera te reíste en serio.', 'Hiciste la fila con bandeja. Uno te guardó el puesto y otro te robó el flan.') },
    ] },
  { id: 'jetlag', de: 'entrenador', cuando: 'llegada', cada: 80, peso: 4, si: (m) => !!m.juegas && m.sinJugar > 0 && distancia(zonaDe(m.pais), zonaDe(m.juegas.pais)) === 2,
    texto: 'Para tu cuerpo son las cuatro de la mañana. Para el resto es mediodía y hay sol. ¿Siesta cortita, o aguantamos despiertos hasta la noche?',
    salidas: [
      { t: 'Una siesta cortita', da: { estado: ['fresco', 2] }, dice: 'Media hora justa. Despertaste sin saber cómo te llamas, pero fresco.', azar: { p: 0.33, avisa: '1 de cada 3: despiertas a las tres de la mañana', da: { estado: ['maldormido', 2] }, dice: 'La cortita duró siete horas. A las tres de la mañana ya te sabías el techo de memoria.' } },
      { t: 'Aguanto, y entreno', da: { xp: 5, energia: -8 }, dice: 'A las ocho te dormiste sobre la sopa. Al otro día ya eras de acá.' },
    ] },
  { id: 'chofer', de: 'organizador', cuando: 'llegada', una: true, si: (m) => !!m.juegas && !m.juegas.local && !chico(m.juegas),
    texto: 'Tu chofer es hincha tuyo y viene nervioso. Quiere pasar a saludar a su mamá contigo arriba del auto. Dice que queda de camino. Más o menos.',
    salidas: [
      { t: 'Vamos donde la mamá', da: (m) => ({ animo: 9, energia: -4, vuelve: { carta: 'chaleco', entre: [8, 18], dato: { ciudad: ciudad(aqui(m)), puesto: m.puesto > 2000 ? '' : String(m.puesto) } } }), dice: 'Te dio sopa, pan y un sobrino para la foto. Llegaste tarde y con comida para tres días.' },
      { t: 'Otro día. Directo al club', da: { xp: 4 }, dice: 'Manejó callado. En un semáforo la llamó y puso el altavoz, por si querías decir algo.' },
    ] },
  { id: 'chaleco', de: 'agente', cuando: 'semana', citada: true,
    texto: (m) => `Llegó un paquete: la mamá del chofer de ${m.dato.ciudad} te tejió un chaleco. Atrás dice ${m.dato.puesto ? `${m.dato.puesto}, tu ranking de ese día` : '"campeón", por si acaso'}. Pica un poco. ¿Qué hacemos con él?`,
    salidas: [
      { t: 'Me lo pongo para viajar', da: { animo: 9, conf: { agente: -3 } }, dice: 'Pica, pero abriga. En los aeropuertos te preguntan dónde se compra.' },
      { t: 'Rematémoslo para su barrio', da: { conf: { hinchas: 11 } }, dice: 'Lo compró el propio chofer. Su mamá ya está tejiendo otro.' },
    ] },
  { id: 'central-seis', de: 'organizador', cuando: 'llegada', cada: 70, si: (m) => !!m.juegas && !chico(m.juegas),
    texto: gira('Para practicar me queda la cancha central, pero a las seis de la mañana. O la 14 al mediodía, con tres abuelitos y un perro mirando.', 'Me quedan dos huecos para practicar: la cancha central a las seis de la mañana, o la 14 al mediodía, que está pegada a los juegos infantiles.', 'La central está libre a las seis de la mañana, cuando recién pasan los del aseo. La 14 está libre al mediodía, cuando todo el mundo almuerza mirando. ¿Cuál te anoto?'),
    salidas: [
      { t: 'La central, a las seis', da: { estado: ['confianza', 2], energia: -5 }, dice: gira('Vacía da más susto que llena. Pero ya sabes dónde queda todo, hasta los baños.' , 'Salió el sol justo cuando sacabas. La central vacía tiene eco, y el eco te aplaudió.', 'Entrenaste entre escobas y mangueras. El jefe de aseo te mostró dónde pega el viento.')},
      { t: 'La 14, al mediodía', da: { conf: { hinchas: 6 }, animo: 4 }, dice: gira('Los abuelitos llevaron termo y te corrigieron el saque. El perro estuvo de acuerdo.' , 'Los niños del tobogán te contaban los golpes. Llegaron hasta veintinueve, que es hasta donde saben.', 'Te aplaudieron con la boca llena. Alguien te guardó un pedazo de torta en una servilleta.')},
    ] },
  { id: 'coctel', de: 'agente', cuando: 'llegada', cada: 70, si: (m) => grande(m) && m.puesto <= 150,
    texto: gira('Hoy hay cóctel de auspiciadores: dos horas de pie, sonriendo, y comida del tamaño de una uña. Quieren verte un rato. ¿Vas?', 'Cena de gala del torneo: mesa redonda, seis cubiertos por persona y un ministro que quiere hablar de su revés. ¿Te espero abajo?', 'Los que pagan los carteles de la cancha te quieren conocer. Son catorce, y todos traen una raqueta para que se la mires. ¿Bajas?'),
    salidas: [
      { t: 'Voy, y sonrío', da: { fama: 0.06, conf: { agente: 5 }, energia: -7 }, dice: gira('Contaste la misma anécdota trece veces. En la última ya eras el héroe.' , 'Te equivocaste de tenedor y el ministro te copió. Su revés, en cambio, no tiene arreglo.', 'Miraste catorce raquetas y a todas les dijiste que sí. Una era de bádminton.')},
      { t: 'Ceno y me acuesto', da: { estado: ['fresco', 1], conf: { agente: -4 } }, dice: gira('Les dije que estabas concentrado. Era verdad: dormías muy concentrado.' , 'Pediste sopa a la pieza. El ministro le explicó su revés a tu silla vacía.', 'Bajé yo. Ahora hay catorce personas convencidas de que sé de cuerdas.')},
    ] },
  { id: 'secar', de: 'organizador', cuando: 'llegada', una: true, peso: 1.4, si: (m) => chico(m.juegas),
    texto: 'Llovió toda la noche y somos dos para secar seis canchas: yo y mi cuñado, que no se agacha. Si alguien ayuda, hoy se entrena.',
    salidas: [
      { t: 'Pásame un trapo', da: (m) => ({ xp: 3, energia: -7, conf: { hinchas: 5 }, vuelve: { carta: 'secar2', entre: [6, 16], dato: { ciudad: ciudad(aqui(m)) } } }), dice: 'Secaste dos canchas con tu propia toalla. El cuñado dio indicaciones desde la reja.' },
      { t: 'Espero con un café', da: { energia: 6, animo: -3 }, dice: 'Estuvieron listas a las ocho de la noche. Ya eras amigo del señor del café.' },
    ] },
  { id: 'secar2', de: 'organizador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `No se me olvida quién secó mi cancha de ${m.dato.ciudad} con su propia toalla. Esta semana te pago el hotel, o te pago una clínica con niños. Elige tú.`,
    salidas: [
      { t: 'El hotel, y duermo', da: { energia: 11 }, dice: 'Pieza con tina y sin cuñado. Dormiste como se duerme cuando paga otro.' },
      { t: 'La clínica', da: { plata: 1.6, energia: -5 }, dice: 'Treinta niños. El mejor le pega con las dos manos y con los ojos cerrados.' },
    ] },
  { id: 'harto', de: 'entrenador', cuando: 'llegada', cada: 100, peso: 1.6, si: (m) => grande(m) && m.puesto > 40 && m.puesto <= 500,
    texto: 'Uno de los diez mejores necesita con quién pelotear mañana a las siete. Preguntó por "ese que corre harto". Creo que eres tú.',
    salidas: [
      { t: 'Voy, y le pego con todo', da: { xp: 8, energia: -10 }, dice: 'Le aguantaste una hora. Al final te dijo "good". Viniendo de él, eso es un discurso.' },
      { t: 'Voy, y le doy ritmo', da: (m) => ({ xp: 3, energia: -4, vuelve: { carta: 'harto2', entre: [6, 14], dato: { torneo: el(aqui(m).nombre) } } }), dice: 'Ni una sorpresa en una hora. Al despedirse dijo tu nombre casi bien.' },
      { t: 'A las siete duermo', da: { estado: ['fresco', 2] }, dice: 'Fue otro. Tú soñaste que ibas, y en el sueño le ganabas.' },
    ] },
  { id: 'harto2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `¿Te acuerdas del top diez con el que peloteaste en ${m.dato.torneo}? Te quiere tres días en su casa como sparring. Tiene cancha, cocinero y un lago.`,
    salidas: [
      { t: 'Voy a aprender', da: { xp: 9, energia: -9 }, dice: 'Aprendiste a qué hora se acuesta: a las nueve. Ese era todo el secreto.' },
      { t: 'Voy, pero cobro', da: { plata: 2, energia: -7, xp: 3 }, dice: 'Le pareció de lo más normal. Debiste pedir más: el lago tenía nombre.' },
    ] },
  { id: 'pato', de: 'organizador', cuando: 'llegada', una: true, peso: 1.4, si: (m) => chico(m.juegas),
    texto: 'Se enfermó el que hace de mascota. Es un pato. Mide uno ochenta, contando el pico. No te estoy pidiendo nada, solo te estoy mostrando el traje.',
    salidas: [
      { t: 'Dame el pato, diez minutos', da: (m) => ({ conf: { hinchas: 12 }, energia: -6, vuelve: { carta: 'pato2', entre: [6, 16], dato: { torneo: del(aqui(m).nombre) } } }), dice: 'Bailaste, te caíste y te levantaste bailando. Los niños gritaban "¡pato, pato!".' },
      { t: 'Conozco al indicado', da: { animo: 9, conf: { amigo: -6 } }, dice: (m) => `Le dijiste a ${m.amigo} que era una sesión de fotos. Lo era. El pato nunca bailó tan enojado.` },
    ] },
  { id: 'pato2', de: 'agente', cuando: 'semana', citada: true,
    texto: (m) => `Apareció la foto: el pato ${m.dato.torneo} eras tú, con la cabeza debajo del brazo. Una marca de cloro la quiere para su campaña.`,
    salidas: [
      { t: 'Que paguen por el pato', da: { plata: 1.5, animo: -4, conf: { agente: 5 } }, dice: 'Sales en un cartel de cuatro metros. Tu mamá te reconoció por las rodillas.' },
      { t: 'El pato no se vende', da: { conf: { hinchas: 11 } }, dice: 'Lo leyeron en la radio. Ya se armó un club de hinchas. Del pato.' },
    ] },
  { id: 'huevos', de: 'entrenador', cuando: 'llegada', cada: 110, si: (m) => ['doscientos', 'quinientos'].includes(m.juegas?.cat ?? '') && m.puesto > 50,
    texto: 'El hotel oficial está al frente, y lo saben, porque cobran como si vinieras con la copa. El otro queda a cincuenta minutos, pero el desayuno trae huevos.',
    salidas: [
      { t: 'Al frente, y camino', da: (m) => ({ plata: -vale(m, 0.8, 2500), estado: ['fresco', 2] }), dice: 'Tres minutos de la cama a la cancha. Los caminaste lento, para que valieran la pena.' },
      { t: 'El lejano, con huevos', da: (m) => ({ plata: vale(m, 0.3, 900), energia: -5 }), dice: 'Te hiciste amigo de los tres choferes de la micro. Uno ya te guarda asiento.' },
    ] },
  { id: 'zapatillas', de: 'entrenador', cuando: 'llegada', cada: 110, peso: 4, si: (m) => !!m.juegas && m.juegas.sup !== 'dura' && m.puesto > 150 && m.sinJugar > 0,
    texto: (m) => `Trajiste zapatillas de cemento y esto es ${aqui(m).sup}. Vas a patinar como vaca en hielo. Venden las buenas a la vuelta, o aprendemos a deslizarnos.`,
    salidas: [
      { t: 'Compro las buenas', da: (m) => ({ plata: -vale(m, 0.4, 500), estado: ['piernas', 4] }), dice: 'Nuevas, blancas y durísimas. A la hora ya eran de otro color.' },
      { t: 'Aprendo a deslizarme', da: { xp: 7 }, dice: 'Te caíste tres veces. A la cuarta ya parecía a propósito.', azar: { p: 0.17, avisa: '1 de cada 6: tobillo torcido, dos semanas', da: { xp: 3, lesion: ['Tobillo torcido', 2] }, dice: 'La última te salió preciosa y caíste mal. Vendado aguanta el torneo, pero después hay que parar.' } },
    ] },
  { id: 'bombo', de: 'hinchas', firma: 'La galería', cuando: 'llegada', cada: 100, peso: 1.6, si: (m) => !!m.juegas?.local,
    texto: 'Trajimos un bombo, una trompeta y un tío que no se calla. ¿Tocamos en todos los puntos, o solo en los importantes?',
    salidas: [
      { t: 'Toquen en todos', da: { conf: { hinchas: 11 }, estado: ['presion', 1] }, dice: 'Al tercer game ya se sabían tu apellido en el edificio del lado.' },
      { t: 'Solo en los importantes', da: { estado: ['confianza', 1], conf: { hinchas: -2 } }, dice: 'Para el del bombo, todos son importantes. Pero hizo el esfuerzo.' },
    ] },
  { id: 'sandias', de: 'amigo', cuando: 'llegada', una: true, si: (m) => chico(m.juegas),
    texto: 'Se echó a perder el bus a veinte kilómetros del club. Nos lleva un camión de sandías que sale ahora mismo, o pagamos un taxi. El del camión ya prendió el motor.',
    salidas: [
      { t: 'Arriba, con las sandías', da: { animo: 8, energia: -5, conf: { amigo: 4 } }, dice: 'Llegaron con olor a verano y una sandía de regalo. Se la comió el club entero, de pie.' },
      { t: 'Taxi, que mañana se juega', da: (m) => ({ plata: -vale(m, 0.6, 70), estado: ['fresco', 1] }), dice: 'El taxista les contó su vida entera. Cobró por kilómetro, no por capítulo.' },
    ] },
  { id: 'credencial', de: 'casa', firma: 'Tu papá', cuando: 'llegada', una: true, peso: 9, si: (m) => m.juegas?.cat === 'slam' && m.edad <= 23 && m.mejor > 25,
    texto: '¿Es verdad que a los jugadores les dan una credencial con foto? Mándame una foto de la foto. No es para presumir. Es para mostrarla en la pega, no más.',
    salidas: [
      { t: 'Te la regalo cuando vuelva', da: (m) => ({ conf: { casa: 10 }, vuelve: { carta: 'credencial2', entre: [4, 9], dato: { torneo: del(aqui(m).nombre) } } }), dice: 'Preguntó si venía con el cordón. Quedó tranquilo cuando supo que sí.' },
      { t: 'Mejor ven a verla', da: (m) => ({ plata: -vale(m, 0.9, 2800), conf: { casa: 14 } }), dice: 'Llegó de terno, con la credencial de visita por fuera. No se la sacó en tres días.' },
    ] },
  { id: 'credencial2', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: (m) => `El papá fue a comprar pan con tu credencial ${m.dato.torneo} colgada al cuello. Lo dejaron pasar primero en la fila. ¿Le decimos algo?`,
    salidas: [
      { t: 'Nada. Que la use siempre', da: { conf: { casa: 9 }, animo: 4 }, dice: 'Ayer la llevó al dentista. Jura que lo trataron distinto.' },
      { t: 'La próxima lo llevo conmigo', da: (m) => ({ plata: -vale(m, 1, 3500), conf: { casa: 15 } }), dice: 'Ya tiene dos. Las alterna según la ocasión.' },
    ] },
  { id: 'terno', de: 'organizador', cuando: 'llegada', cada: 150, peso: 9, si: (m) => m.juegas?.cat === 'finales',
    texto: 'Foto oficial de los ocho: terno, zapatos lustrados y cara de estar tranquilo. El auto pasa a las siete. ¿Cómo llegas?',
    salidas: [
      { t: 'De terno, impecable', da: { fama: 0.05, energia: -4, conf: { agente: 5 } }, dice: 'Saliste mirando a otra cámara, igual que los otros siete. Quedó elegante de todas formas.' },
      { t: 'De buzo, vengo a jugar', da: { conf: { hinchas: 9, agente: -5 } }, dice: 'Siete ternos y un buzo. En la foto, los siete miran el buzo.' },
    ] },
  { id: 'alfombra', de: 'agente', cuando: 'llegada', cada: 130, si: (m) => !!m.juegas && !m.juegas.local && m.puesto > 40,
    texto: 'Perdiste la conexión y el próximo vuelo sale a las seis. Hay un hotel carísimo, o una alfombra gratis al lado de la puerta 14. ¿Qué te reservo?',
    salidas: [
      { t: 'El hotel, aunque duela', da: (m) => ({ plata: -vale(m, 0.6, 350), energia: 4 }), dice: 'Cuatro horas de cama. Te llevaste hasta los jabones, por principio.' },
      { t: 'La alfombra de la puerta 14', da: { estado: ['maldormido', 1], conf: { hinchas: 8 } }, dice: 'Dormiste abrazado a las raquetas. Alguien te sacó una foto y ahora todos te quieren.' },
    ] },
  { id: 'calor', de: 'entrenador', cuando: 'llegada', cada: 90, si: (m) => !!m.juegas && calor(m.juegas, m.sem) && m.energia > 40,
    texto: gira(
      'Hay treinta y ocho grados a la sombra, y la sombra está ocupada. ¿Entrenamos al mediodía, para acostumbrarnos, o de noche, como la gente normal?',
      'Se derritió el hielo antes de llegar a la cancha. ¿Practicamos a las doce, para que el cuerpo aprenda, o cuando se vaya el sol?',
    ),
    salidas: [
      { t: 'Al mediodía, con gorro', da: { estado: ['fondo', 5], energia: -7 }, dice: gira('Tomaste cinco litros de agua y te salieron seis. Pero el calor ya no te asusta.', 'A las doce y media no quedaba ni tu sombra. El cuerpo aprendió, y reclamó todo el rato.') },
      { t: 'De noche, como la gente', da: { energia: 4, animo: 5 }, dice: gira('Había luna, grillos y cero insolados. Se podía hasta conversar.', 'Prendieron los focos y llegaron todos los bichos del país. Pero corría viento.') },
    ] },
];

/** La noche y la hora antes del partido. Lo que se elige aqui dura un partido. */
const GOLPE = (g: string) => { const k = g.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return ESTADOS[k] ? k : 'mente'; };
const ANTES: Carta[] = [
  { id: 'orquesta', de: 'amigo', cuando: 'antes', cada: 130, si: (m) => !!m.juegas && !m.juegas.local,
    texto: gira('En el salón del hotel hay matrimonio y la orquesta toca hasta las tres. El novio vio pasar tus raquetas y pregunta si bajas a saludar. ¿Qué le digo?', 'En nuestro piso celebra un equipo de vóleibol entero, con un parlante del porte de un refrigerador. El capitán vio tus raquetas y quiere que pases a saludar. ¿Qué le digo?'),
    salidas: [
      { t: 'Diez minutos, nada más', da: { animo: 9, conf: { hinchas: 4 }, estado: ['maldormido', 1] }, dice: gira('Fueron cuarenta. Sales en la foto oficial, entre la suegra y la torta.', 'Fue una hora. Te enseñaron a rematar, y dejaste una marca en el techo.') },
      { t: 'Que me cambien de pieza', da: (m) => ({ plata: -vale(m, 0.4, 300), estado: ['fresco', 1] }), dice: gira('Último piso, silencio y una almohada con forma de pan. Dormiste ocho horas.', 'Te dieron una pieza chica, callada, con una planta que también duerme. Ocho horas de corrido.') },
    ] },
  { id: 'mariscos', de: 'amigo', cuando: 'antes', cada: 60, si: (m) => !!m.juegas,
    texto: gira('Hay una marisquería a la vuelta. Huele bien, está vacía y es baratísima. ¿Qué podría salir mal?', 'Un carrito vende brochetas en la esquina. Hay fila, hay humo y el señor canta mientras cocina. ¿Qué podría salir mal?', 'Mi tía me enseñó un guiso por teléfono y el hotel me prestó la cocina. Le puse de todo. ¿Qué podría salir mal?'),
    salidas: [
      { t: 'Dos platos, y al tiro', da: { animo: 9, conf: { amigo: 5 } }, dice: gira('Estaban buenísimos. El dueño salió a abrazarlos: eran sus primeros clientes del mes.', 'Riquísimos. El señor les dedicó una canción y les dio la receta completa, menos una cosa.', 'Increíble, pero quedó bueno. Ni él sabe qué le puso, así que no se va a repetir nunca.'), azar: { p: 0.3, avisa: '1 de cada 3: pasas la noche en el baño', da: { estado: ['maldormido', 1], energia: -8 }, dice: 'Te leíste completa la etiqueta del champú. Varias veces.' } },
      { t: 'Arroz y a la cama', da: { estado: ['fresco', 1], conf: { amigo: -3 } }, dice: gira('Fome y perfecto. A las diez dormías, y el arroz también.' , 'Arroz con arroz. Te dormiste escuchando al señor del carrito, que afina bastante.', 'Comiste arroz. Tu amigo probó su propio guiso, y los dos terminaron comiendo arroz.')},
    ] },
  { id: 'video', de: 'entrenador', cuando: 'antes', cada: 56, si: (m) => !!m.contra,
    texto: gira((m) => `Tengo tres horas de video de ${otro(m)}. También tengo la versión corta, que dura lo mismo que este café.`, (m) => `Preparé una hora de puntos de ${otro(m)} y un gráfico que me quedó precioso. Si no tienes ganas, te lo cuento en dos frases.`),
    salidas: [
      { t: 'Todo, con pausa y libreta', da: { estado: ['resto', 1], xp: 3, energia: -6 }, dice: gira('A la segunda hora ya sabías dónde saca, qué desayuna y cómo se amarra los cordones.' , 'Terminaste sabiendo hasta con qué mano abre la botella. El gráfico, la verdad, estaba lindo.')},
      { t: 'La corta, y dos cafés', da: { estado: ['mente', 1], energia: 2 }, dice: gira('Versión corta: muévelo harto y respira. El segundo café era para mí.' , 'Frase uno: muévelo. Frase dos: respira. El café esta vez lo pagaste tú.')},
    ] },
  { id: 'living', de: 'casa', firma: 'Tu mamá', cuando: 'antes', cada: 70, peso: 6, si: (m) => m.contra?.falta === 0,
    texto: 'Todavía faltan horas para la final y ya hay dieciocho personas en mi living. Una trajo cotillón. ¿Te ponemos un minuto en altavoz?',
    salidas: [
      { t: 'Ponme en altavoz', da: { animo: 11, estado: ['presion', 1] }, dice: 'Gritaron tanto que se cortó. El cotillón siguió sonando solo.' },
      { t: 'Después, mamá. Ya estoy adentro', da: { estado: ['confianza', 1], conf: { casa: -4 } }, dice: 'Cortó bajito. Los dieciocho te mandan fuerza en silencio, que es mucho más difícil.' },
    ] },
  { id: 'pasaje', de: 'agente', cuando: 'antes', cada: 60, si: (m) => !!m.contra && m.contra.falta > 0 && !m.juegas?.local,
    texto: gira('Tu vuelo de vuelta sale mañana. Cambiarlo ahora cuesta la mitad que cambiarlo si ganas. ¿Lo cambio, o esperamos?', 'Recepción pregunta si te quedas otra noche. Si digo que sí ahora, sale barato. Si esperamos a que ganes, la cobran como si fuera el premio. ¿Qué digo?', 'Tu ropa está en la lavandería. Puede estar mañana por poco, o ahora mismo por harto. Si ganas, la vas a necesitar. ¿La apuro?'),
    salidas: [
      { t: 'Dale ahora: voy a ganar', da: (m) => ({ plata: -vale(m, 0.4, 350), estado: ['confianza', 1] }), dice: gira('Cambiado. Si pierdes, te quedan dos días para mirar palomas.' , 'Pagada. Tu almohada ya te guardó el puesto.', 'Llegó tibia y doblada. Ahora tienes ropa limpia para la ronda que viene.')},
      { t: 'Espera, no lo digas tan fuerte', da: { animo: 5 }, dice: gira('Queda así. Tu maleta está al lado de la puerta, haciéndose la lesa.' , 'Queda así. La señora de recepción cruzó los dedos y no quiso decir por qué.', 'Queda para mañana. Por si acaso, lavaste una polera en el lavamanos. No se lo digas a nadie.')},
    ] },
  { id: 'cartel', de: 'nino', firma: 'Emilia', cuando: 'antes', cada: 100, peso: 2.5, si: (m) => !!m.juegas?.local && !!m.contra,
    texto: 'Vine en dos buses con mi abuelo y un cartel que dice "GANA, PORFA". Si ganas hoy, ¿me lo firmas? Si pierdes también, pero me va a dar más pena.',
    salidas: [
      { t: 'Te lo firmo cuando gane', da: { promete: { id: 'cartel', a: 'hinchas', texto: 'Ganar y firmarle el cartel a Emilia', reto: { tipo: 'ganar', n: 1 }, semanas: 1, bien: { conf: { hinchas: 13 }, animo: 5 }, mal: { animo: -5 }, diceBien: 'Le firmaste el cartel a Emilia. Abajo ella agregó, con lápiz: "GANÓ".', diceMal: 'Emilia te esperó igual. Dice que el cartel también sirve para el próximo partido.' } }, dice: 'Se sentó en primera fila. El cartel es más grande que ella.' },
      { t: 'Te lo firmo ahora mismo', da: { conf: { hinchas: 6 }, animo: 3 }, dice: 'Quedó lindo. Vas a jugar con plumón en los dedos.' },
    ] },
  { id: 'lentes-oscuros', de: 'casa', firma: 'Tu papá', cuando: 'antes', cada: 110, peso: 1.6, si: (m) => !!m.juegas && (m.edad <= 21 || m.juegas.local),
    texto: 'Vine a verte. Te prometo que no voy a gritar entre punto y punto. ¿Me siento adelante o donde no me veas?',
    salidas: [
      { t: 'Adelante, cerca de mi banca', da: { conf: { casa: 10 }, estado: ['presion', 1] }, dice: 'Cumplió: no gritó. Eso sí, dejó las uñas en la baranda.' },
      { t: 'Donde no te vea, papá', da: { estado: ['mente', 1], conf: { casa: -5 } }, dice: 'Se fue a la última fila, con lentes oscuros. Lo reconociste al primer punto.' },
    ] },
  { id: 'venda', de: 'kine', cuando: 'antes', cada: 90, peso: 2, si: (m) => !!m.juegas && !!m.equipo.kine && m.energia < 60,
    texto: gira('Esa rodilla amaneció rara. Vendada firme, hoy corres como siempre y mañana te lo cobra. Sin venda hoy llegas tarde a todas, pero mañana estás entero. ¿Qué le digo?', 'Bajaste la escalera y tu rodilla sonó hasta la recepción. Con venda firme hoy corres, y mañana te lo cobra. Sin venda llegas tarde a todas, pero mañana estás entero. ¿Qué hago?'),
    salidas: [
      { t: 'Véndala, hoy corro', da: { energia: -7, animo: 4 }, dice: gira('Quedó dura como yeso. Corre lo que quieras, pero no me hagas piruetas.', 'Lista. Al tercer juego se te olvida que la tienes, y a la noche te acuerdas.'), azar: { p: 0.12, avisa: '1 de cada 8: dos semanas parado al terminar', da: { estado: ['rodilla', 1], lesion: ['Rodilla inflamada', 2] }, dice: 'Se quejó en el calentamiento. Vas a poder jugar, pero después paramos dos semanas.' } },
      { t: 'Sin venda, y puntos cortos', da: { estado: ['rodilla', 1], energia: 6 }, dice: gira('Bien. Saca, sube, y que corra el otro.', 'Bien pensado. Hoy la rodilla mira el partido sentada y el saque trabaja.') },
    ] },
  { id: 'tension', de: 'encordador', cuando: 'antes', cada: 56, si: (m) => !!m.juegas && !!m.equipo.encordador,
    texto: gira('¿Cómo te dejo las cuerdas? Más sueltas, y el saque sale volando. Más apretadas, y la derecha va justo donde miras. Las dos cosas no se pueden, ya lo intenté.', 'Me falta decidir el último medio kilo de tus cuerdas. Un poco menos, y el saque silba. Un poco más, y la derecha obedece. ¿Para dónde lo muevo?', 'Hoy hay humedad y las cuerdas andan sentidas. Las puedo soltar para el saque o apretar para la derecha. ¿A cuál le doy el gusto?'),
    salidas: [
      { t: 'Que salga volando', da: { estado: ['saque', 1] }, dice: gira('Suenan como guitarra de fogata. De la puntería te encargas tú.' , 'Medio kilo menos. Le avisé al señor de la tercera fila que esté atento.', 'Sueltas, entonces. Si rompes una sacando, me la guardas de recuerdo.')},
      { t: 'Que vaya donde miro', da: { estado: ['derecha', 1] }, dice: gira('Quedaron como tabla. Tu codo preguntó por mí, y no de buena manera.' , 'Medio kilo más. La pelota va a ir justo donde tú digas, así que piénsalo bien.', 'Apretadas. Suenan como puerta de caja fuerte, y eso me gusta.')},
    ] },
  { id: 'abuela-patio', de: 'casa', firma: 'Tu mamá', cuando: 'antes', cada: 110, peso: 2.4, si: (m) => !!m.contra && m.racha >= 2,
    texto: gira((m) => `Tu abuela descubrió que ganas cuando ella no mira. Lleva ${m.racha} partidos sentada en el patio, con frío. ¿Le digo que entre?`, 'A tu abuela le dio nervio, apagó la tele y ganaste. Ahora no quiere prenderla más: se entera por los gritos del vecino. ¿Le digo que vea este?'),
    salidas: [
      { t: 'Que lo vea, por favor', da: { conf: { casa: 10 }, estado: ['presion', 1] }, dice: gira('Entró. Lo ve con una mano en la cara y dos dedos abiertos.', 'La prendió sin volumen. Los gritos del vecino le llegan dos segundos antes que la imagen.') },
      { t: 'Un partido más sin mirar', da: { estado: ['confianza', 1], conf: { casa: -6 } }, dice: gira('Dice que bueno, pero que alguien le lleve un té y le cante el marcador.', 'Dijo que bueno. El vecino prometió gritar claro, y con apellidos.') },
    ] },
  { id: 'espera', de: 'organizador', cuando: 'antes', cada: 60, si: (m) => !!m.contra && m.contra.falta > 0,
    texto: gira('El partido de antes va en el tercer set y no quiere terminar. Pueden ser diez minutos o una hora y media. ¿Te aviso o te despierto?', 'Los del partido anterior llevan cuatro horas y ninguno de los dos quiere perder. Ya se acabó el helado. ¿Esperas despierto, o te aviso?'),
    salidas: [
      { t: 'Me quedo saltando, caliente', da: { estado: ['piernas', 1], energia: -3 }, dice: gira('Saltaste cincuenta minutos. El guardia terminó saltando contigo.' , 'Saltaste, trotaste y le enseñaste a saltar a una voluntaria. Entraste echando humo.')},
      { t: 'Despiértame', da: { energia: 7 }, dice: gira('Veinte minutos en una colchoneta azul. Entraste como nuevo.', 'Dormiste en el pasillo, con una toalla de almohada. Entraste con cara de domingo, pero de los buenos.'), azar: { p: 0.3, avisa: '1 de cada 3: entras medio dormido', da: { estado: ['maldormido', 1], energia: 5 }, dice: 'Te llamaron en la mejor parte del sueño. Entraste con la marca del sillón en la cara.' } },
    ] },
  { id: 'dato', de: 'amigo', cuando: 'antes', cada: 60, si: (m) => !!m.contra && !m.contra.esAmigo && m.contra.puesto > 15,
    texto: gira((m) => `Yo ya jugué con ${otro(m)}. Te cuento para dónde saca cuando va perdiendo. Te cuesta un almuerzo con postre.`, (m) => `A ${otro(m)} lo he mirado mil veces desde la tribuna. Tengo el resumen en una servilleta. Te la cambio por un almuerzo, con postre.`),
    salidas: [
      { t: 'Trato, con postre y café', da: (m) => ({ plata: -vale(m, 0.3, 60), estado: ['resto', 1], conf: { amigo: 4 } }), dice: gira('Al medio, siempre al medio. Lo anotaste en la mano y se borró, pero ya te lo sabías.' , 'El resumen tenía tres puntos. El segundo estaba borrado con salsa, pero se entendía.')},
      { t: 'Gracias, hoy juego a lo mío', da: { estado: ['mente', 1], animo: 3 }, dice: gira('Se encogió de hombros. El postre se lo comió igual.' , 'Guardó la servilleta como quien guarda un billete premiado.')},
    ] },
  { id: 'ritual', de: 'entrenador', cuando: 'antes', una: true, peso: 1.6, si: (m) => !!m.contra && m.va > 2,
    texto: 'Los grandes hacen siempre lo mismo antes de sacar, para que la cabeza sepa que empezó el punto. Inventemos lo tuyo. Algo corto, y que no dé vergüenza.',
    salidas: [
      { t: 'Tres botes y un soplido', da: { estado: ['mente', 3], vuelve: { carta: 'mismo-gesto', entre: [6, 16], dato: { gesto: 'das tres botes y soplas' } } }, dice: 'Tres botes, soplido, saque. Al segundo game ya lo hacías sin pensar.' },
      { t: 'Mirar las cuerdas y contar', da: { estado: ['saque', 3], vuelve: { carta: 'mismo-gesto', entre: [6, 16], dato: { gesto: 'miras las cuerdas y cuentas hasta cuatro' } } }, dice: 'Cuentas hasta cuatro. Una vez llegaste a siete, y el juez tosió.' },
      { t: 'Nada. Saco y listo', da: { animo: 6 }, dice: 'También es un gesto. El más corto del circuito.' },
    ] },
  { id: 'primera-vez', de: 'entrenador', cuando: 'antes', una: true, noEspera: true, peso: 20, si: (m) => m.juegas?.cat === 'slam' && !m.hizo('hito-grande'),
    texto: 'Una sola vez en la vida se entra por primera vez a un lugar así. ¿Pasas rápido, para no pensar, o te paras un minuto a mirarlo todo?',
    salidas: [
      { t: 'Un minuto, y lo miro todo', da: { animo: 12, estado: ['presion', 1] }, dice: 'Contaste las filas hasta la treinta. Después te temblaron las manos, como corresponde.' },
      { t: 'Cabeza abajo y a jugar', da: { estado: ['mente', 1] }, dice: 'Miraste solo tus zapatillas. El lugar lo conociste después, en la foto.' },
    ] },
  { id: 'bencina', de: 'preparador', cuando: 'antes', cada: 90, peso: 1.6, si: (m) => !!m.contra && !!m.equipo.preparador && m.energia < 65,
    texto: gira('Te queda bencina para un partido largo o para dos cortos. ¿Lo hacemos largo, desde atrás, o salimos a cortarlo?', 'Las piernas te duran una hora. Después vas a jugar con el puro orgullo. ¿Las gastamos de a poco, desde atrás, o todas al principio?'),
    salidas: [
      { t: 'Largo, que se canse el otro', da: { estado: ['fondo', 1], energia: -5 }, dice: gira('Come plátano, toma agua y no mires el reloj. Que el reloj lo mire el otro.', 'Entonces trota, no corras. Al final lo quiero ver a él con las manos en las rodillas.') },
      { t: 'Cortito y a la casa', da: { estado: ['saque', 1] }, dice: gira('Saque, un golpe, y a otra cosa. Si un punto pasa de ocho pelotas, me debes una.', 'Sal con hambre. Si en veinte minutos no vas arriba, cambiamos de plan y de zapatillas.') },
    ] },
  { id: 'visera', de: 'entrenador', firma: 'Don Lalo', cuando: 'antes', cada: 110, si: (m) => !!m.contra && !m.equipo.entrenador,
    texto: 'Te voy a ver por el teléfono de mi señora. Se corta, pero algo se ve. ¿Me haces una seña cuando entres, para saber cuál eres?',
    salidas: [
      { t: 'Me toco la visera', da: { conf: { entrenador: 9 }, animo: 3 }, dice: 'Te vio. Gritó tan fuerte que se cortó la llamada.' },
      { t: 'No puedo, me desconcentro', da: { estado: ['mente', 1], conf: { entrenador: -3 } }, dice: 'Dijo que bueno, que igual te conoce por la forma de caminar.' },
    ] },
  { id: 'moneda', de: 'organizador', cuando: 'antes', una: true, peso: 1.4, si: (m) => !!m.contra && !!m.juegas && !chico(m.juegas),
    texto: 'El niño que tira la moneda lleva tres días ensayando y está más blanco que las líneas. Entran en cinco minutos. ¿Le dices algo?',
    salidas: [
      { t: 'Respiramos juntos', da: (m) => ({ conf: { hinchas: 6 }, animo: 4, vuelve: { carta: 'moneda2', entre: [8, 18], dato: { torneo: el(aqui(m).nombre) } } }), dice: 'La moneda le cayó en el pie. Se rieron los dos, y a ti también se te pasaron los nervios.' },
      { t: 'Sigo en lo mío', da: { estado: ['mente', 1] }, dice: 'Ni lo viste. Después te contaron que la tiró perfecto.' },
    ] },
  { id: 'moneda2', de: 'organizador', cuando: 'semana', citada: true,
    texto: (m) => `El niño que tiró la moneda contigo en ${m.dato.torneo} contó en su colegio que son amigos. Nadie le cree. Me escribió la mamá, medio en broma. Medio.`,
    salidas: [
      { t: 'Aparezco en su recreo', da: { conf: { hinchas: 13 }, energia: -6 }, dice: 'Primero silencio, después un grito. El niño solo dijo: "¿Vieron?".' },
      { t: 'Le mando un video al curso', da: { conf: { hinchas: 7 }, animo: 3 }, dice: 'La profe lo puso tres veces. A la tercera, el niño ya firmaba autógrafos.' },
    ] },
  { id: 'ultima-hora', de: 'entrenador', cuando: 'antes', cada: 30, si: (m) => !!m.contra,
    texto: gira((m) => `Hoy te toca ${otro(m)}${delMundo(m)}. ${m.contra?.favorito ? 'Nadie espera que ganes, y eso es comodísimo.' : 'Todos dan por hecho que ganas, y eso pesa.'} Queda una hora de cancha. ¿En qué la gastamos?`, (m) => `Hoy toca ${otro(m)}${delMundo(m)}. Nos dieron una hora en la cancha 3, al lado del regador. ¿En qué la ocupamos?`, (m) => `Tenemos una hora para preparar a ${otro(m)}. Ni un minuto más, porque después entra una clase de yoga. ¿Qué hacemos con ella?`),
    salidas: [
      { t: 'En mi mejor golpe', da: (m) => ({ estado: [GOLPE(m.fuerte), 2], energia: -3 }), dice: gira((m) => `Tu ${m.fuerte} sonó tan lindo que apagaron la música de al lado.` , (m) => `Tu ${m.fuerte}, veinte veces seguidas adentro. Hasta el regador se detuvo a mirar.`, (m) => `Sesenta minutos de tu ${m.fuerte}. Las de yoga pidieron que le bajaras el volumen.`)},
      { t: 'En lo que más me cuesta', da: { xp: 5, energia: -6 }, dice: gira('Una hora de lo que no te gusta. Hoy no se nota. En un mes, sí.' , 'Salió feo, salió regular y salió casi bien. Por algo se empieza.', 'Fallaste treinta. Las de yoga te explicaron que lo importante es el proceso.')},
      { t: 'En respirar y mirar el techo', da: { energia: 6 }, dice: gira('Elongaste, comiste un plátano y contaste las lámparas. Eso también es entrenar.' , 'No había techo, así que miraste nubes. Dices que una se parecía a mí.', 'Te quedaste a la clase de yoga. La postura del árbol no te salió, pero la del arbusto sí.')},
    ] },
];

/** Recien terminado: los que llaman primero. Las preguntas de la prensa van aparte. */
const DESPUES: Carta[] = [
  { id: 'comiste', de: 'casa', firma: 'Tu mamá', cuando: 'despues', cada: 54, peso: 2, si: (m) => !!m.ultimo && !m.ultimo.gane,
    texto: gira('Perdiste, ya vi. ¿Comiste?', 'Vi hasta el final. La tele la apagué yo, no tu papá. ¿Comiste?', 'No me cuentes del partido. Cuéntame qué vas a comer.'),
    salidas: [
      { t: 'Sí, mamá. Cuéntame de allá', da: { animo: 9, energia: -3 }, dice: gira('Te contó del vecino, del perro y de una tía operada. Cortaste con hambre y con otra cara.' , 'Te contó de la lluvia, de la tía y de una gotera con nombre. Terminaste riéndote con el tenedor en el aire.', 'Le leíste la carta entera del restorán. Eligió ella, desde la casa, y te contó toda la semana.')},
      { t: 'Hoy no quiero hablar, mamá', da: { estado: ['mente', 2], conf: { casa: -4 } }, dice: gira('Cortó despacito. A los diez minutos llegó comida a tu pieza, con tu nombre.' , 'Dijo "ya, mi amor" y no preguntó más. Esa noche te hizo la cama, aunque no ibas a llegar.', 'Cortó. Al minuto te mandó la dirección de un lugar que tiene sopa.')},
    ] },
  { id: 'peluqueria', de: 'entrenador', firma: 'Don Lalo', cuando: 'despues', cada: 110, peso: 6, si: (m) => !m.equipo.entrenador && !!m.ultimo?.gane && m.ultimo.sorpresa > 0.15,
    texto: (m) => `Vi el último juego en ${chico(m.ultimo) ? 'el teléfono de mi peluquero' : 'la tele de la peluquería'}. Me corté el pelo dos veces para que no me echaran. ¡Qué manera de gritar!`,
    salidas: [
      { t: '¿Y qué me viste de malo?', da: (m) => ({ estado: [GOLPE(m.flojo), 3] }), dice: 'Dos cosas, y las anotó en el diario de ayer. El diario se fue con el pelo, pero se acordaba.' },
      { t: 'Cuéntame cómo gritaste', da: { animo: 9, conf: { entrenador: 4 } }, dice: 'Lo actuó completo por teléfono. Atrás aplaudía el peluquero.' },
    ] },
  { id: 'en-caliente', de: 'entrenador', cuando: 'despues', cada: 60, peso: 3, si: (m) => !!m.ultimo && !m.ultimo.gane && m.ultimo.sorpresa < -0.25,
    texto: gira('Ese partido era tuyo y los dos lo sabemos. ¿Lo hablamos ahora, en caliente, o mañana, cuando se te pase la cara?', 'Anoté siete cosas de ese partido. Cuatro me dan rabia y tres me dan risa. ¿Las vemos ahora, o mañana con desayuno?'),
    salidas: [
      { t: 'Ahora, y sin anestesia', da: (m) => ({ estado: [GOLPE(m.flojo), 4], animo: -7 }), dice: gira('Fueron diez minutos duros. Al final te compró un helado, sin decir nada.' , 'Partieron por las de rabia. Cuando llegaron a las de risa ya eran las doce, y se rieron igual.')},
      { t: 'Mañana, en frío', da: { animo: 7, conf: { entrenador: -2 } }, dice: gira('A las nueve, entonces. Trae la cara que tengas.' , 'Mañana, entonces, con huevos. Hoy mira el techo un rato, que también ayuda.')},
    ] },
  { id: 'reja', de: 'organizador', cuando: 'despues', cada: 60, peso: 2, si: (m) => !!m.ultimo?.gane && !chico(m.ultimo),
    texto: gira('Hay doscientas personas con lápiz en la reja y tu bus sale en diez minutos. Si lo pierdes, son cuarenta a pie. Minutos, no personas.', 'Un curso entero vino a verte con la polera puesta, para que se la firmes. Son treinta, y tu bus sale en diez minutos.', 'En la reja hay una fila que da vuelta la esquina. El primero lleva cinco horas y trajo a su suegra. Tu bus sale en diez minutos.'),
    salidas: [
      { t: 'Firmo hasta el último', da: { conf: { hinchas: 13 }, energia: -6 }, dice: gira('Volviste caminando, con la mano dormida. Una señora te hizo firmar un paraguas.' , 'Firmaste treinta y una, contando a la profe. Volviste en taxi, y el taxista también quiso.', 'Se acabó el lápiz antes que la fila. La suegra tenía otro, y se fue contigo hasta el hotel, conversando.')},
      { t: 'Firmo corriendo al bus', da: { energia: 6, conf: { hinchas: -3 } }, dice: gira('Alcanzaste veinte autógrafos, un yeso y un helado. El helado fue sin querer.' , 'Firmaste doce, trotando. Las otras dieciocho dicen algo parecido a tu nombre.', 'Le firmaste al primero, a la suegra y a siete más. El bus te esperó con la puerta abierta y cara larga.')},
    ] },
  { id: 'la-hora', de: 'casa', firma: 'Tu hermana', cuando: 'despues', cada: 80, peso: 3, si: (m) => !!m.ultimo && !m.ultimo.gane && m.ultimo.paliza,
    texto: gira('Vi el marcador y creí que era la hora. ¿Ya se puede bromear, o todavía no?', 'Estuve a punto de llamar para preguntar si estabas jugando tú o el primo. ¿Ya se puede bromear, o todavía no?'),
    salidas: [
      { t: 'Ya, ríete', da: { animo: 9, conf: { casa: 3 } }, dice: gira('Se rieron diez minutos. En el once te dijo algo bonito, y no lo piensa repetir.' , 'Se rieron hasta que dolió. Te hizo prometer que el primo no juega nunca más.')},
      { t: 'Todavía no, porfa', da: { estado: ['mente', 2], conf: { casa: -3 } }, dice: gira('Pidió perdón y te mandó una foto de una sopa. Con ella, eso es un abrazo.' , 'Cambió de tema en medio segundo. Te habló de un gato que aprendió a abrir puertas.')},
    ] },
  { id: 'linea', de: 'casa', firma: 'Tu papá', cuando: 'despues', cada: 54, peso: 9, si: (m) => !!m.ultimo?.gane && m.ultimo.falta === 0,
    texto: gira('¡Campeón! Tu mamá corre en círculos por el patio y yo no encuentro las llaves para salir a la calle. ¿Qué hacemos, hijo?', '¡Campeón! El vecino prendió una sirena de bomberos. No es bombero, la tiene y punto. La cuadra entera pregunta por ti. ¿Qué les digo?'),
    salidas: [
      { t: 'Espérenme, que viajo hoy', da: { conf: { casa: 13 }, energia: -6 }, dice: gira('Llegaste de madrugada. Las llaves estaban en el refrigerador, arriba de la torta.' , 'Llegaste cuando aclaraba y la sirena sonó de nuevo. Nadie durmió y nadie reclamó.')},
      { t: 'Quédate en línea, no más', da: { animo: 11 }, dice: gira('No dijeron nada como tres minutos. Fue la mejor conversación del año.' , 'Dejaron el teléfono en el medio de la mesa y los escuchaste celebrar. No hizo falta decir nada.')},
    ] },
  { id: 'porfiado', de: 'entrenador', cuando: 'despues', cada: 90, peso: 3, si: (m) => !!m.ultimo?.gane && m.ultimo.remontada,
    texto: 'Cuando ibas abajo yo ya estaba guardando las cosas. Te lo digo ahora porque ganaste. ¿De dónde sacaste eso?',
    salidas: [
      { t: 'De lo que entrenamos', da: { conf: { entrenador: 11 } }, dice: 'Se sacó los lentes y los limpió. Estaban limpios.' },
      { t: 'De puro porfiado', da: { estado: ['confianza', 2] }, dice: 'Eso no se entrena. Lo anoté igual, con dos signos de exclamación.' },
    ] },
];

/** Entre un ano y otro. Sale una sola por ano, asi que pesa mas y dura mas. La energia ya parte llena. */
const PRE: Carta[] = [
  { id: 'pre-donde', de: 'entrenador', cuando: 'pretemporada', cada: 140, si: (m) => !m.lesion,
    texto: 'Hay que armar el año. En la altura se te salen los pulmones, pero vuelven más grandes. En la playa se te hunden las piernas, pero vuelven livianas. O acá, cerca de tu mamá.',
    salidas: [
      { t: 'A la altura', da: { estado: ['fondo', 6], energia: -7 }, dice: 'El primer día te cansaste subiendo una escalera. El último la subiste cantando.' },
      { t: 'A la playa', da: { estado: ['piernas', 6], energia: -7 }, dice: 'Corriste tanto en la arena que todavía te sale de las zapatillas.' },
      { t: 'Acá, cerca de mi mamá', da: { conf: { casa: 13 }, animo: 3 }, dice: 'Corriste en la plaza, con público. Un señor te pidió que no pisaras el pasto.' },
    ] },
  { id: 'pre-golpe', de: 'entrenador', cuando: 'pretemporada', cada: 90, peso: 1.6, si: (m) => !m.lesion && m.fuerte !== m.flojo,
    texto: (m) => `La firme, antes de partir el año: ¿arreglamos tu ${m.flojo}, que cojea, o afilamos tu ${m.fuerte}, que da susto? Para las dos cosas no alcanza el tiempo.`,
    salidas: [
      { t: 'Arreglar lo que cojea', da: (m) => ({ estado: [GOLPE(m.flojo), 6], xp: 4, animo: -7, vuelve: { carta: 'pre-golpe2', entre: [14, 24], dato: { golpe: m.flojo } } }), dice: (m) => `Mil pelotas diarias a tu ${m.flojo}. El día veinte dejó de cojear. El veintiuno corrió.` },
      { t: 'Afilar lo que da susto', da: (m) => ({ estado: [GOLPE(m.fuerte), 6], animo: 5, vuelve: { carta: 'pre-golpe3', entre: [14, 24], dato: { golpe: m.fuerte } } }), dice: (m) => `Tu ${m.fuerte} ya rompió dos conos y una silla. La silla nadie la ha cobrado.` },
    ] },
  { id: 'pre-golpe2', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `¿Te acuerdas de que en la pretemporada arreglamos tu ${m.dato.golpe}? Los rivales ya no te buscan por ahí. Andan confundidos. ¿Seguimos, o lo dejamos hasta aquí?`,
    salidas: [
      { t: 'Una vuelta más', da: (m) => ({ estado: [GOLPE(m.dato.golpe), 5], energia: -5 }), dice: 'Otra semana con la misma canción. Ya te la sabes con los ojos cerrados.' },
      { t: 'Hasta aquí. Hoy, asado', da: { conf: { entrenador: 9 }, animo: 5 }, dice: 'El asado quedó crudo por un lado. Dijo que así se ve por dónde falta trabajar.' },
    ] },
  { id: 'pre-golpe3', de: 'entrenador', cuando: 'semana', citada: true, si: (m) => !m.lesion,
    texto: (m) => `Tu ${m.dato.golpe}, la obra de la pretemporada, ya tiene fama. Todos se paran un metro más atrás para esperarte. ¿Les seguimos pegando, o les tiramos dejadas?`,
    salidas: [
      { t: 'Dejadas, por pura maldad', da: { estado: ['toque', 5], energia: -4 }, dice: 'Practicaste hasta que una volvió sola a tu lado de la red.' },
      { t: 'Más fuerte todavía', da: { xp: 7, energia: -8 }, dice: 'Rompiste otra silla. El club ahora pone puras bancas de cemento.' },
    ] },
  { id: 'pre-navidad', de: 'casa', firma: 'Tu mamá', cuando: 'pretemporada', cada: 140, si: (m) => !m.lesion,
    texto: 'En esta casa la Navidad es el día en que tú llegas. ¿Cuántos días te quedas? Pregunto por el pavo. Bueno, no es por el pavo.',
    salidas: [
      { t: 'Diez días, sin raqueta', da: { conf: { casa: 14 }, animo: 9, xp: -3 }, dice: 'Subiste un kilo y medio. El medio es puro cariño.' },
      { t: 'Dos días, y a entrenar', da: { xp: 6, conf: { casa: -9 } }, dice: 'Te fuiste con pavo para diez días, por si se te hacía corto el viaje.' },
    ] },
  { id: 'pre-cumple', de: 'casa', firma: 'Tu hermana', cuando: 'pretemporada', cada: 140,
    texto: (m) => `Cumples ${m.edad} y pediste "algo chico". La mamá invitó a cuarenta personas. Para ella, esto es algo chico.`,
    salidas: [
      { t: 'Que vengan los cuarenta', da: { animo: 11, conf: { casa: 6 }, energia: -5 }, dice: 'Vinieron cincuenta y dos. Todavía nadie sabe quién trajo al mago.' },
      { t: 'Comida con los de siempre', da: { estado: ['fresco', 4], conf: { casa: -6 } }, dice: 'Fueron siete, hubo pan recién hecho y a las once dormías. La mamá avisó a los otros, uno por uno.' },
    ] },
  { id: 'pre-equipo', de: 'entrenador', cuando: 'pretemporada', cada: 140, si: (m) => !!m.equipo.entrenador && !m.pobre,
    texto: 'El equipo anda con cara de aeropuerto. Unos días juntos, sin raquetas, nos arreglan el año. ¿Invitas tú?',
    salidas: [
      { t: 'Cinco días de mar, yo invito', da: (m) => ({ plata: -vale(m, 1.5, 14000), conf: { entrenador: 15 }, animo: 6 }), dice: 'Les tengo miedo a las gaviotas. Ahora lo sabe todo el equipo.' },
      { t: 'Un asado, y al trabajo', da: { conf: { entrenador: 5 }, xp: 8 }, dice: 'Se quemó la carne y nadie se hizo cargo. Hablaron de eso hasta mayo.' },
    ] },
  { id: 'pre-hambre', de: 'entrenador', cuando: 'pretemporada', cada: 140, si: (m) => !m.lesion,
    texto: '¿Cómo quieres partir: con veinte partidos de práctica en el cuerpo, o descansado y con hambre de cancha?',
    salidas: [
      { t: 'Con veinte partidos', da: { estado: ['confianza', 5], energia: -9 }, dice: 'Ganaste trece y perdiste siete. Uno lo arbitró tu primo, y de ese no se habla.' },
      { t: 'Descansado y con hambre', da: { estado: ['fresco', 4] }, dice: 'Dos semanas sin tocar la raqueta. Cuando la agarraste de nuevo, le pediste perdón.' },
    ] },
  { id: 'pre-cuerdas', de: 'encordador', cuando: 'pretemporada', cada: 140, peso: 1.6, si: (m) => !!m.equipo.encordador,
    texto: 'Probé una cuerda nueva en tu raqueta. La pelota se queda pegada un segundo más y sale con rabia. Lo malo: tu mano va a extrañar la de antes.',
    salidas: [
      { t: 'Pon la nueva', da: (m) => ({ estado: ['derecha', 6], plata: -vale(m, 0.5, 1200) }), dice: 'Las primeras veinte se fueron a la calle. La veintiuna bajó como piedra.' },
      { t: 'Déjame la de siempre', da: { estado: ['mente', 5] }, dice: 'Te entiendo. Hay cosas que no se cambian: las cuerdas y el puesto en la mesa.' },
    ] },
  { id: 'pre-gira', de: 'agente', cuando: 'pretemporada', cada: 90, peso: 2, si: (m) => !m.lesion && m.puesto <= 40,
    texto: (m) => `Cinco ciudades en siete días, puras exhibiciones. Pagan ${m.us(3)} y te aplauden hasta cuando estornudas. El descanso queda para otra vida.`,
    salidas: [
      { t: 'Hago la maleta', da: { plata: 3, energia: -13, conf: { agente: 7 } }, dice: 'En la cuarta ciudad saludaste a la gente de la tercera. Aplaudieron igual.' },
      { t: 'Paso. Quiero llegar entero', da: { estado: ['fresco', 4], conf: { agente: -6 } }, dice: 'Les dije que no tres veces. A la cuarta les mandé una foto tuya durmiendo.' },
    ] },
  { id: 'pre-plazo', de: 'casa', firma: 'Tu papá', cuando: 'pretemporada', cada: 90, peso: 2.5, si: (m) => m.puesto > 250 && m.edad <= 28,
    texto: (m) => `Con tu mamá hicimos números y da para otro año. Te ayudamos con ${m.us(1.5)}. Si de aquí a diciembre llegas a los ${escalon(m.puesto)}, no preguntamos nunca más. ¿Trato?`,
    salidas: [
      { t: 'Trato, papá', da: (m) => ({ plata: 1.5, promete: { id: 'plazo', a: 'casa', texto: `Llegar a los ${escalon(m.puesto)} primeros antes de fin de año`, reto: { tipo: 'puesto', n: escalon(m.puesto) }, semanas: 46, bien: { conf: { casa: 15 }, animo: 10 }, mal: { conf: { casa: -6 }, animo: -5 }, diceBien: 'Llegaste con plazo y todo. Tu papá rompió la hoja de los números y guardó los pedazos, de recuerdo.', diceMal: 'No se llegó al número. Tu papá hizo otra hoja de cuentas. Arriba escribió: "otro año".' } }), dice: 'Se dieron la mano, como en las películas. Después te abrazó, como en la casa.' },
      { t: 'Los plazos me los pongo yo', da: { estado: ['confianza', 5], conf: { casa: -8 } }, dice: 'Se quedó callado. Después dijo que a tu edad él habría contestado igual.' },
    ] },
  { id: 'pre-puerta', de: 'entrenador', cuando: 'pretemporada', cada: 90, peso: 3, si: (m) => m.edad >= 34,
    texto: 'Te escuché levantarte de la silla: sonaste como puerta vieja. ¿Este año vamos de a poco, o vamos por una copa más?',
    salidas: [
      { t: 'De a poco, y que dure', da: { estado: ['fresco', 5] }, dice: 'Le echamos aceite a la puerta. Abre suave y todavía cierra fuerte.' },
      { t: 'Por una copa más', da: { promete: { id: 'una-mas', a: 'entrenador', texto: 'Ganar una copa más este año, la que sea', reto: { tipo: 'ronda', falta: 0 }, semanas: 46, bien: { animo: 14, conf: { hinchas: 10, entrenador: 8 } }, mal: { animo: -5 }, diceBien: 'Una copa más. La puerta vieja sonó igual, pero esta vez era la de la vitrina.', diceMal: 'Este año no hubo copa. El espacio de la vitrina sigue ahí, y no tiene apuro.' }, conf: { entrenador: 4 } }, dice: 'Entonces dejo un espacio en la vitrina. Chico, para no presionar.' },
    ] },
  { id: 'pre-torta', de: 'casa', firma: 'Tu papá', cuando: 'pretemporada', cada: 140, si: (m) => !m.lesion && m.ganados > 0,
    texto: 'El club te hace una cena. Va todo el barrio, hay un discurso de cincuenta minutos y una torta con tu cara. ¿Vienes?',
    salidas: [
      { t: 'Voy, y parto la torta', da: { conf: { hinchas: 12, casa: 6 }, energia: -4 }, dice: 'Partiste por la nariz. El discurso duró una hora y diez.' },
      { t: 'Mando un video y entreno', da: { xp: 5, conf: { hinchas: -8 } }, dice: 'Se comieron la torta igual. Te guardaron una oreja.' },
    ] },
  { id: 'pre-cerro', de: 'amigo', cuando: 'pretemporada', cada: 140, si: (m) => !m.lesion,
    texto: 'Año nuevo en el cerro: choripanes, un telescopio que no funciona y cero zapatillas de tenis. Volvemos el 2. O el 4. ¿Vienes?',
    salidas: [
      { t: 'Voy, y llevo el pan', da: { animo: 11, conf: { amigo: 9 }, xp: -2 }, dice: 'A las doce abrazaron a puros desconocidos. Volvieron el 5.' },
      { t: 'Yo parto el año entrenando', da: { xp: 6, conf: { amigo: -9 } }, dice: 'El 1 de enero a las ocho estaban solo tú y el gato del club. Te miró con respeto.' },
    ] },
  { id: 'pre-curso', de: 'casa', firma: 'Tu mamá', cuando: 'pretemporada', una: true, peso: 5, si: (m) => !m.lesion && m.edad <= 19,
    texto: 'El viaje de curso cae justo cuando parte tu pretemporada. Ya pagamos la primera cuota, así que por la plata no te preocupes. Preocúpate de lo otro.',
    salidas: [
      { t: 'Me voy con mi curso', da: { animo: 15, conf: { casa: 5 }, xp: -2 }, dice: 'Cinco días sin dormir y una canción que no se te sale. Ni en los puntos de quiebre.' },
      { t: 'Me quedo entrenando', da: { xp: 6, animo: -9 }, dice: 'Te trajeron un llavero. Es feo, y lo llevas en el bolso de las raquetas.' },
    ] },
  { id: 'azucar', de: 'casa', firma: 'Tu hermana', cuando: 'pretemporada', cada: 140, peso: 1.6,
    texto: 'Escribe un deseo para este año en un papel. Lo guardo en el tarro del azúcar y lo leemos antes de que se acabe el año. Sin trampa, y con letra que se entienda.',
    salidas: [
      { t: 'Ganar un título', da: { estado: ['confianza', 5], vuelve: { carta: 'azucar2', entre: [36, 42], dato: { pedi: 'titulo' } } }, dice: 'Lo doblaste en ocho. Igual alcanzó a leer la T.' },
      { t: 'Que no me duela nada', da: { estado: ['fresco', 5], vuelve: { carta: 'azucar2', entre: [36, 42], dato: { pedi: 'sano' } } }, dice: 'Quedó en el tarro, al lado de las pastillas para la espalda del papá.' },
      { t: 'Que sigamos todos juntos', da: { conf: { casa: 15 }, animo: 5, vuelve: { carta: 'azucar2', entre: [36, 42], dato: { pedi: 'todos' } } }, dice: 'Lo leyó, obvio. Por eso te abrazó sin decir nada.' },
    ] },
  { id: 'azucar2', de: 'casa', firma: 'Tu hermana', cuando: 'semana', citada: true,
    texto: (m) => `Abrí el tarro del azúcar. En tu papel pediste ${m.dato.pedi === 'titulo' ? `ganar un título. ${m.titulosAno ? 'Ya está cumplido, así que le dibujé una copa.' : 'Todavía queda año, así que lo volví a doblar.'}` : m.dato.pedi === 'sano' ? `que no te doliera nada. ${m.lesion ? 'El azúcar hace lo que puede.' : 'Toqué madera antes de escribirte.'}` : 'que siguiéramos todos juntos. La mamá lo leyó y tuvo que salir un rato al patio.'}`,
    salidas: [
      { t: 'Escribo otro, por si acaso', da: { animo: 9 }, dice: 'Ahora hay dos papeles. En ese tarro ya queda poca azúcar.' },
      { t: 'Pónganlo en el refrigerador', da: { conf: { casa: 9 } }, dice: 'Quedó con un imán de sandía, arriba de la cuenta de la luz.' },
    ] },
  { id: 'pre-hoja', de: 'entrenador', cuando: 'pretemporada', cada: 140, si: (m) => m.ganados + m.perdidos > 5,
    texto: 'Puse tu año en una hoja. Por delante está lo que hiciste. Por atrás, lo que te faltó. ¿Qué lado lees primero?',
    salidas: [
      { t: 'Lo que hice', da: { estado: ['confianza', 6] }, dice: 'Eran once cosas. Te habías olvidado de ocho.' },
      { t: 'Lo que me faltó', da: { xp: 8, animo: -7 }, dice: 'Eran once cosas. La última decía "reírse más", y fue la que más costó leer.' },
    ] },
  { id: 'pre-comilon', de: 'amigo', cuando: 'pretemporada', cada: 140, si: (m) => !m.lesion && !m.pobre,
    texto: 'Mi club cerró por vacaciones y el tuyo tiene canchas. ¿Hago la pretemporada contigo? Como poco. Ya, mentira.',
    salidas: [
      { t: 'Ven, hay pieza', da: (m) => ({ xp: 8, conf: { amigo: 10 }, plata: -vale(m, 1, 2500), energia: -6 }), dice: 'Se comió todo y te hizo correr todo. Quedaron a mano.' },
      { t: 'Esta la hago solo', da: { estado: ['mente', 6], xp: 2, conf: { amigo: -6 } }, dice: 'Tres semanas de silencio. Contaste las líneas de la cancha. Son siempre las mismas.' },
    ] },
];

/** Estar parado, tener muchos anos o llevar mucho tiempo aqui: donde antes faltaba conversacion. */
const LARGAS: Carta[] = [
  // Lesionado
  { id: 'compania', de: 'amigo', cuando: 'semana', peso: 4, cada: 70, si: (m) => ya(m) && !!m.lesion,
    texto: gira('Vengo a hacerte compañía. Traje naipes, un parlante y ninguna noticia del ranking. ¿Cuánto rato me aguantas?', 'Te traigo un juego de mesa, una planta y los chismes del camarín. Uno es muy bueno. ¿Cuánto rato me aguantas?'),
    salidas: [
      { t: 'Toda la tarde', da: { conf: { amigo: 9 }, animo: 7, energia: -3 }, dice: gira('Ganó todas las partidas y se comió lo que había. Te dolió la guata, pero de la risa.', 'El chisme era sobre ti. Estaba bastante equivocado, y te gustó más que la verdad.') },
      { t: 'Una hora, que tengo terapia', da: { energia: 9, conf: { amigo: 2 } }, dice: gira('Jugaron una sola, la perdiste y te fuiste a la camilla con dignidad.', 'Alcanzó para la planta y medio chisme. La otra mitad te la debe.') },
    ] },
  { id: 'media-hora', de: 'entrenador', cuando: 'semana', peso: 4, cada: 70, si: (m) => ya(m) && !!m.lesion && m.energia > 35,
    texto: gira('El doctor dice que todavía no. Tú dices que ya no duele. La cancha dos está libre y nadie mira. ¿Qué hacemos?', 'Te pillé pegándole a una pelota contra la puerta del refrigerador. El doctor dice que todavía no. ¿Qué hacemos?', 'Hace tres días que tienes el bolso armado al lado de la puerta. El doctor dice que todavía no. ¿Qué hacemos?'),
    salidas: [
      { t: 'Media hora, despacito', da: { xp: 5, animo: 7 }, dice: 'Treinta minutos justos, con reloj. No dolió. Le pegaste a todo con una sonrisa enorme.', azar: { p: 0.33, avisa: '1 de cada 3: te resientes y pierdes energía', da: { energia: -16, animo: -6 }, dice: 'A los diez minutos pusiste una cara. Hielo, sillón y un doctor que no dice nada, pero mira.' } },
      { t: 'Lo que diga el doctor', da: { energia: 10, conf: { entrenador: 4 } }, dice: 'Te sentaste a mirar. A la media hora ya corregías a los de la cancha dos.' },
    ] },
  { id: 'video-vuelta', de: 'hinchas', firma: 'La galería', cuando: 'semana', una: true, peso: 5, si: (m) => ya(m) && !!m.lesion,
    texto: 'Grabamos un video para que vuelvas luego: salen setenta personas y un gato. ¿Te lo mandamos ahora, o el día que vuelvas?',
    salidas: [
      { t: 'Ahora, me hace falta', da: { animo: 12 }, dice: 'Lo viste cuatro veces. El gato no dice nada, pero se le entiende.' },
      { t: 'El día que vuelva', da: { estado: ['confianza', 4], conf: { hinchas: 3 } }, dice: 'Quedó guardado. Todas las semanas le agregan a alguien. Ya hay un segundo gato.' },
    ] },
  { id: 'pre-sillon', de: 'casa', firma: 'Tu mamá', cuando: 'pretemporada', cada: 45, peso: 4, si: (m) => !!m.lesion,
    texto: gira('Todos andan subiendo cerros y tú tienes permiso para puro mirar. ¿En qué gastamos este comienzo de año?', 'Año nuevo, y tú en reposo. El doctor me dio la lista de lo que no puedes hacer. Es larga. ¿Qué hacemos con lo que queda?'),
    salidas: [
      { t: 'Ver tenis, con libreta', da: { estado: ['resto', 7], conf: { casa: -3 } }, dice: 'Llenaste dos libretas. De tanto acompañarte, ahora yo también le reclamo a la tele.' },
      { t: 'Nada, pero bien hecho', da: { energia: 15, xp: -2 }, dice: 'Siesta con horario, sopa y ventana. Se te puso la cara de las fotos antiguas.' },
      { t: 'Ordenar las fotos', da: { conf: { casa: 10 }, animo: 5 }, dice: 'Apareció una en que tienes la raqueta al revés. Quedó en el refrigerador.' },
    ] },
  { id: 'pre-pizarra', de: 'entrenador', cuando: 'pretemporada', cada: 45, peso: 3, si: (m) => !!m.lesion,
    texto: gira('Con esa lesión no hay cerro ni pesas. Hay pizarra, video y una pelota para apretar. Dos horas al día. ¿Te sirve, o esperamos el alta?', 'Te preparé una pretemporada sentado: pizarra, naipes y películas de tu saque. ¿Partimos, o esperamos el alta?'),
    salidas: [
      { t: 'Pizarra y video, vamos', da: { estado: ['mente', 8], energia: -4 }, dice: gira('Ahora ves la cancha desde arriba, como en el diario. Se nos acabó el plumón verde.', 'Descubriste que mueves una ceja antes de sacar abierto. Esa ceja se jubila hoy.') },
      { t: 'Esperemos el alta tranquilos', da: { energia: 14, conf: { entrenador: -3 } }, dice: 'Descansaste de verdad. En la pizarra quedó un solo dibujo, y es un sándwich.' },
    ] },
  // Los anos
  { id: 'calentar', de: 'entrenador', cuando: 'semana', cada: 85, si: (m) => sano(m) && m.edad >= 34 && m.energia > 35,
    texto: gira('Antes calentabas en cinco minutos. Hoy vamos en cuarenta y la espalda todavía no firma. ¿Hacemos la rutina completa, o la cortita?', 'La rutina de hoy: elástico, rodillo, pelota grande y una conversación con la rodilla. Recién ahí, la raqueta. ¿Completa, o cortita?', 'Llegaste a las ocho y le pegaste a la primera pelota a las nueve. Entre medio sonaste como bolsa de papas fritas. ¿Rutina completa, o cortita?'),
    salidas: [
      { t: 'Completa, y con música', da: { estado: ['fresco', 4], xp: -2 }, dice: gira('La espalda firmó en la tercera canción. El club entero ya se sabe la lista.', 'La rodilla pidió ir primero. Desde entonces no interrumpe.', 'Una hora de ruidos y después, silencio. Le pegaste suelto toda la mañana.') },
      { t: 'Cortita, y a jugar', da: { xp: 6, energia: -8 }, dice: gira('Las primeras veinte pelotas fueron de otro. Desde ahí, todas tuyas.', 'Partiste tieso y terminaste volando. La rodilla mandó un reclamo por escrito.', 'Diez minutos y a la cancha. Los ruidos siguieron, pero con ritmo.') },
    ] },
  { id: 'senor', de: 'amigo', cuando: 'semana', cada: 110, si: (m) => sano(m) && m.edad >= 34,
    texto: gira('En el camarín sonó una canción y la cantaron todos menos tú. Después un juvenil te dio el asiento y te dijo "señor". ¿Cómo estamos?', 'Un juvenil me preguntó si el señor de la cancha dos partió jugando con raqueta de madera. El señor eres tú. ¿Qué le digo?'),
    salidas: [
      { t: 'Que venga a entrenar conmigo', da: { xp: 3, energia: -6, conf: { amigo: 4, hinchas: 5 } }, dice: gira('Llegó con la canción. Tú le enseñaste a esperar la pelota. Él a ti, el coro.', 'Le prestaste una de madera. Duró tres pelotas y pidió la suya de vuelta.') },
      { t: 'Señor, y a mucha honra', da: { estado: ['confianza', 3], animo: 4 }, dice: gira('Desde hoy medio camarín te dice señor. Te guardan la ducha que sí sale caliente.', 'Se corrió la voz. Ahora te dejan pasar primero hasta en el bufé.') },
    ] },
  { id: 'leyendas', de: 'agente', cuando: 'semana', cada: 110, si: (m) => sano(m) && m.edad >= 35 && m.mejor <= 250 && m.puesto > 90 && m.energia > 40,
    texto: gira('Te invitan al circuito de leyendas: dos partidos, hotel bueno y nadie corre más de la cuenta. Pagan mejor que donde jugamos ahora. ¿Qué digo?', 'Un torneo de leyendas te quiere el próximo mes. Hay banda, discurso y una cancha un poquito más chica. ¿Qué contesto?'),
    salidas: [
      { t: 'Voy, con risa incluida', da: { plata: 2.2, energia: -6, conf: { entrenador: -5 } }, dice: gira('Ganaste uno y perdiste el otro con un señor de 61 que no falló ninguna.', 'Jugaste dos partidos y bailaste uno. El de la banda te pidió la muñequera.') },
      { t: 'Todavía no soy leyenda', da: { estado: ['confianza', 4], conf: { agente: -4 } }, dice: gira('Cortaste y pediste cancha. Esa semana le pegaste como si te debieran algo.', 'Les dije que llamaran en diez años. Preguntaron si podía ser en cinco.') },
    ] },
  { id: 'record-viejo', de: 'organizador', cuando: 'llegada', una: true, peso: 5, si: (m) => ['doscientos', 'challenger', 'futuro'].includes(m.juegas?.cat ?? '') && m.edad >= 37,
    texto: 'Revisé los archivos: si ganas un partido aquí, nadie lo habrá hecho con más años que tú en este torneo. El cartel ya está pintado. ¿Lo cuelgo?',
    salidas: [
      { t: 'Cuélgalo hoy', da: { conf: { hinchas: 10 }, estado: ['presion', 1] }, dice: 'Está en la entrada, al lado de los helados. La gente pregunta a qué hora juegas.' },
      { t: 'Cuando gane, y chiquito', da: { estado: ['confianza', 1], conf: { hinchas: -3 } }, dice: 'Quedó detrás del mesón. Cada vez que pasas, te muestran una esquina.' },
    ] },
  { id: 'munequera', de: 'hinchas', firma: 'Una pasapelotas', cuando: 'llegada', una: true, peso: 5, si: (m) => !!m.juegas && m.edad >= 37,
    texto: 'Mi papá fue pasapelotas en un partido suyo. Hoy me toca a mí. Dice que usted le regaló una muñequera y que todavía no la lava.',
    salidas: [
      { t: 'Toma una, y esta se lava', da: { conf: { hinchas: 9 }, animo: 5 }, dice: 'Se la puso al tiro. Le sirve de pulsera, de codera y casi de cinturón.' },
      { t: 'Tráelo y jugamos los tres', da: { conf: { hinchas: 14 }, energia: -7 }, dice: 'Jugaron hasta que apagaron los focos. El papá todavía corre a buscar todas las pelotas.' },
    ] },
  { id: 'treinta', de: 'casa', firma: 'Tu hermana', cuando: 'pretemporada', una: true, peso: 9, si: (m) => m.edad === 30,
    texto: 'Treinta. La mamá mandó a imprimir fotos tuyas gigantes para la fiesta. En una estás en la tina, con una raqueta de plástico y nada más. ¿La dejo?',
    salidas: [
      { t: 'Déjala, y que vengan todos', da: { animo: 11, conf: { casa: 7 }, energia: -6 }, dice: 'La tina quedó en la entrada. Todos se sacaron una foto con la foto, hasta el cartero.' },
      { t: 'Esconde la tina, por favor', da: { estado: ['fresco', 5], conf: { casa: -4 } }, dice: 'Fiesta corta y sin tina. La foto apareció igual, debajo de tu plato.' },
    ] },
  { id: 'cuarenta', de: 'casa', firma: 'Tu hermana', cuando: 'pretemporada', una: true, peso: 9, si: (m) => m.edad === 40,
    texto: 'Cuarenta. La mamá va a poner las cuarenta velas y el papá dejó el extintor al lado de la torta. Viene todo el barrio. ¿Fiesta grande, o la achico?',
    salidas: [
      { t: 'Grande, y con todas las velas', da: { animo: 12, conf: { casa: 7 }, energia: -7 }, dice: 'Las apagaste en tres tandas, con aplausos entre medio. El extintor quedó de adorno.' },
      { t: 'Achícala, mañana hay cancha', da: { estado: ['confianza', 4], conf: { casa: -5 } }, dice: 'Torta a las seis, cama a las diez. Con cuarenta y todo, fuiste el primero en llegar a la cancha.' },
    ] },
  // Para cuando ya se conoce a todo el mundo
  { id: 'dia-libre', de: 'entrenador', cuando: 'semana', cada: 100, si: (m) => sano(m) && m.va > 40 && m.energia < 80,
    texto: gira('Mañana no hay canasto, no hay cerro y no hay video. Un día entero para ti, con una regla: no se habla de tenis. ¿Qué vas a hacer?', 'Te escondí las raquetas. Te las devuelvo pasado mañana. Hasta entonces eres una persona normal. ¿Qué hacen las personas normales?', 'Le puse candado a la cancha y la llave la tiene mi hermana. Mañana es libre, quieras o no. ¿Qué vas a hacer?'),
    salidas: [
      { t: 'Dormir, comer y dormir', da: { energia: 11, xp: -2 }, dice: gira('Dormiste hasta que el sol cambió de ventana. Hubo dos desayunos.', 'Despertaste a las once sin saber qué día era. Eso hacen las personas normales.', 'Te levantaste dos veces, y las dos fue por pan.') },
      { t: 'Salir con mi familia', da: { conf: { casa: 10 }, animo: 4 }, dice: gira('Salieron en auto a ninguna parte. La regla se rompió una sola vez, y fue tu papá.', 'Fueron todos juntos al supermercado. Te perdiste en el pasillo de los cereales.', 'Almuerzo largo y sobremesa más larga. Nadie miró la hora, ni el ranking.') },
      { t: 'Entrenar a escondidas', da: { xp: 6, conf: { entrenador: -5 } }, dice: gira('Te pillé en la muralla a las ocho. Ni siquiera habías desayunado.', 'Le pegaste a la pelota con una sartén. El vecino lo grabó, y la técnica es buena.', 'Saltaste la reja. El candado sigue cerrado. Tu pantalón, no tanto.') },
    ] },
  { id: 'pelota-nueva', de: 'entrenador', cuando: 'semana', cada: 95, si: (m) => sano(m) && m.energia > 40,
    texto: gira('Para el próximo torneo cambiaron la pelota: es más gorda, y a los tres juegos parece un gato. Conseguí dos tarros. ¿Entrenamos con esa?', 'Cambiaron la pelota otra vez. Esta sale apurada, como si la esperaran en otra parte. Conseguí dos tarros. ¿Entrenamos con esa?', 'La pelota del próximo torneo es más dura y suena a puerta. Conseguí dos tarros, no me preguntes cómo. ¿Entrenamos con esa?'),
    salidas: [
      { t: 'Toda la semana con esa', da: { estado: ['toque', 5], energia: -6 }, dice: gira('Al tercer día ya le habías encontrado el modo. Al cuarto le pusiste nombre.', 'Las primeras veinte se fueron a la calle. Después aprendiste a frenarla.', 'Te quedó la mano zumbando, pero allá ya no te pilla de sorpresa.') },
      { t: 'Una pelota es una pelota', da: { xp: 5, animo: 3 }, dice: gira('Entrenaste con las de siempre. A las nuevas las adoptó el gato del club.', 'Seguiste con lo tuyo. Los dos tarros quedaron cerrados, y uno se movía.', 'Entrenaste sin mirar la marca. Los dos tarros quedaron de florero.') },
    ] },
  { id: 'canto', de: 'hinchas', firma: 'La galería', cuando: 'semana', cada: 130, si: (m) => ya(m) && m.puesto <= 500 && m.conf('hinchas') >= 50,
    texto: gira('Te hicimos un canto. Rima con tu apellido, más o menos. ¿Lo estrenamos en el próximo partido, o lo guardamos para uno grande?', 'Hay canto nuevo, con palmas y una parte en que todos se agachan. ¿Lo estrenamos en el próximo partido, o lo guardamos para uno grande?'),
    salidas: [
      { t: 'Estrénenlo, y fuerte', da: { conf: { hinchas: 10 }, estado: ['presion', 2] }, dice: gira('Se escucha hasta en el estacionamiento. El juez de silla lo tararea sin darse cuenta.', 'Se agacharon todos. Un señor todavía está tratando de pararse.') },
      { t: 'Guárdenlo para una final', da: { promete: { id: 'canto', a: 'hinchas', texto: 'Llegar a una final para que estrenen tu canto', reto: { tipo: 'ronda', falta: 1 }, semanas: 30, bien: { conf: { hinchas: 11 }, animo: 8 }, mal: { conf: { hinchas: -4 } }, diceBien: 'Final, y canto. Se equivocaron en la segunda parte y partieron de nuevo.', diceMal: 'No hubo final. El canto sigue guardado, y cada semana le agregan una estrofa.' } }, dice: 'Lo ensayan bajito, para no gastarlo.' },
    ] },
  { id: 'tomates', de: 'casa', firma: 'Tu papá', cuando: 'semana', cada: 140, si: (m) => ya(m) && m.puesto <= 400,
    texto: gira((m) => `El señor de la feria vende "tomates ${m.apellido}". Dice que son los que comes tú y los cobra al doble. ¿Le digo algo?`, 'Abrieron una peluquería de perros con tu apellido. En el letrero hay un perro a punto de sacar. ¿Le digo algo al dueño?'),
    salidas: [
      { t: 'Que pague por el nombre', da: (m) => ({ plata: vale(m, 0.5, 600), fama: 0.03, conf: { agente: 6, casa: -4 } }), dice: gira('Pagó en billetes chicos, con olor a cilantro. Ahora el letrero es más grande.', 'Pagó al contado. Después preguntó cuánto vale usar también tu saque.') },
      { t: 'Déjalo, me cayó bien', da: { conf: { casa: 6, hinchas: 4 }, energia: 3 }, dice: gira('Te guarda un cajón todas las semanas. En la casa ya soñamos en rojo.', 'Te mandó la foto del cliente del mes. Tiene tu misma cara de concentrado.') },
    ] },
  { id: 'apagon', de: 'entrenador', cuando: 'semana', cada: 130, si: (m) => sano(m) && m.energia > 30,
    texto: gira('Se cortó la luz en todo el club y queda una hora de sol. ¿Le pegamos hasta que no se vea nada, o paramos por hoy?', 'Se cortó la luz y se fue hasta el del quiosco. Quedamos tú, yo y un canasto. ¿Seguimos, o paramos por hoy?'),
    salidas: [
      { t: 'Hasta no ver la pelota', da: { xp: 7, energia: -7 }, dice: gira('Las últimas las pegaste por el sonido. Dicen que eso también se entrena.', 'Terminamos con las luces de mi auto. Me quedé sin batería, pero valió la pena.') },
      { t: 'Paremos, y cuéntame algo', da: { conf: { entrenador: 9 }, animo: 4 }, dice: gira('Te conté el punto más largo que he visto. Cada vez que lo cuento tiene diez golpes más.', 'Conversamos dos horas a oscuras. De tenis, nada. Hacía falta.') },
    ] },
  { id: 'votos', de: 'agente', cuando: 'semana', cada: 140, si: (m) => ya(m) && m.puesto <= 300 && m.ganados > 15,
    texto: gira('Un punto tuyo quedó entre los diez mejores del año y ahora vota la gente. Vas sexto. ¿Salgo a pedir votos?', 'Hay votación por la foto del año. En la tuya sales volando, con la lengua afuera. Vas sexto. ¿Salgo a pedir votos?'),
    salidas: [
      { t: 'Pide hasta en el ascensor', da: { conf: { hinchas: 8, agente: 4 }, energia: -4 }, dice: gira('Saliste segundo. Ganó uno en que la pelota pasa por debajo de un paraguas.', 'Saliste segundo. Ganó un pasapelotas abrazando a un perro, y con justicia.') },
      { t: 'Que hable la cancha', da: { conf: { entrenador: 6 }, xp: 3 }, dice: gira('Terminaste sexto. En la práctica lo repetiste y te salió mejor.', 'Terminaste sexto. La lengua ya tiene más seguidores que tú.') },
    ] },
  { id: 'techada', de: 'entrenador', cuando: 'semana', cada: 80, si: (m) => sano(m) && m.energia > 35,
    texto: gira('Llueve hace cuatro días. Queda una cancha techada, que cobra como hotel, o mi garaje, que tiene una gotera pero es gratis. ¿Dónde entrenamos?', 'Hay un viento que mueve hasta los autos. Queda una cancha techada, que cobra como hotel, o salir igual y que la pelota haga lo que quiera. ¿Dónde entrenamos?', 'Están pintando las canchas del club. Queda una techada, que cobra como hotel, o el patio de un colegio, con arcos y todo. ¿Dónde entrenamos?'),
    salidas: [
      { t: 'En la techada, yo invito', da: (m) => ({ plata: -vale(m, 0.4, 120), xp: 7, energia: -5 }), dice: gira('Cancha perfecta. Pagaste la hora completa y le pegaste hasta el minuto sesenta.', 'Adentro, ni una brisa. Se te había olvidado que la pelota también vuela derecho.', 'Cancha impecable, y eco en cada golpe. Sonabas como tres jugadores.') },
      { t: 'Donde sea gratis', da: { conf: { entrenador: 5 }, estado: ['toque', 3], energia: -3 }, dice: gira('Entrenaron entre una bicicleta y una lavadora. Ya le pegas a la gotera de revés.', 'Sacaste derecho y la pelota hizo una curva. Al final la calculabas como marinero.', 'Dos sets contra un arco de fútbol. Quedaron iguales, y el arco pidió revancha.') },
    ] },
  { id: 'reemplazo', de: 'entrenador', cuando: 'semana', cada: 80, si: (m) => sano(m) && m.energia > 40,
    texto: gira('Tu compañero de peloteo está con gripe. Hay dos reemplazos: un zurdo que le pega como si lo hubieran retado, o una niña de trece que no falla ninguna. ¿A quién llamo?', 'Falta uno en la cancha. Puede venir el hijo del carnicero, que saca a doscientos y no sabe adónde, o un cartero de cincuenta que no falla ninguna. ¿A quién llamo?', 'No hay con quién entrenar. Quedan dos: un gigante que rompe cuerdas, o mi hermana, que no falla ninguna hace años. ¿A quién llamo?'),
    salidas: [
      { t: 'Al que le pega más fuerte', da: { estado: ['resto', 4], energia: -7 }, dice: gira('No dijo una palabra en toda la semana. Las pelotas hablaron por él.', 'Devolviste cuarenta seguidas. Las demás están en el techo de la carnicería.', 'Rompió seis cuerdas y una silla. Después de eso, todo te parece lento.') },
      { t: 'A quien no falla ninguna', da: { estado: ['fondo', 4], xp: 2, energia: -5 }, dice: gira('Jugaron un punto de ochenta golpes. Lo ganó ella y se fue a hacer las tareas.', 'El cartero devuelve todo, como corresponde a su oficio.', 'Una hora con la misma pelota. Después ella se fue a almorzar, y tú al suelo.') },
    ] },
  { id: 'arreglar', de: 'casa', firma: 'Tu papá', cuando: 'semana', cada: 80, si: (m) => ya(m) && m.va > 12,
    texto: gira('La llave del lavaplatos gotea y tu mamá dice que la escucha en sueños. Puedo llamar a alguien, o la arreglamos tú y yo, sin saber.', 'Encontré tu bicicleta de cuando ibas a entrenar solo. Le falta casi todo. Puedo llevarla al taller, o la arreglamos tú y yo, sin saber.', 'La puerta del patio no cierra desde el verano pasado. Puedo llamar a alguien, o la arreglamos tú y yo, sin saber.'),
    salidas: [
      { t: 'La arreglamos nosotros', da: { conf: { casa: 10 }, animo: 3, energia: -5 }, dice: gira('Sigue goteando, pero ahora con ritmo. Fue una gran tarde.', 'Sobraron cuatro tornillos. La bicicleta anda, y los tornillos están en un frasco.', 'Ahora abre para el otro lado. Tu mamá dice que siempre la quiso así.') },
      { t: 'Que la vea alguien, yo pago', da: (m) => ({ plata: -vale(m, 0.3, 120), energia: 6 }), dice: gira('La miró, le dio un golpe y dejó de gotear. Cobró por saber dónde.', 'Quedó como nueva. Le hice doce preguntas y me contestó tres.', 'La dejó perfecta en diez minutos. Pasé la tarde abriéndola y cerrándola.') },
    ] },
  { id: 'media-cancha', de: 'entrenador', cuando: 'semana', cada: 80, si: (m) => sano(m) && m.energia > 35,
    texto: gira((m) => `Nos queda media hora de cancha. ¿La gastamos en tu ${m.flojo}, que la necesita, o ponemos un tarro en la línea y vemos quién le pega?`, (m) => `Hoy entrenaste bien y sobró un canasto. O le damos a tu ${m.flojo} hasta aburrirnos, o ponemos el tarro y apostamos el jugo.`, (m) => `Se fueron todos y la cancha es nuestra media hora más. ¿Tu ${m.flojo}, una y otra vez, o la revancha del tarro?`),
    salidas: [
      { t: 'A trabajar, aunque aburra', da: (m) => ({ estado: [GOLPE(m.flojo), 4], animo: -3 }), dice: (m) => `Cien pelotas iguales con tu ${m.flojo}. Las últimas veinte ya no se parecían a las primeras.` },
      { t: 'El tarro, y con apuesta', da: { animo: 8, conf: { entrenador: 5 } }, dice: gira('Ganó el tarro, seis a cuatro. Exigiste revancha.', 'Le pegaste tres veces seguidas y hubo que cambiar el tarro. El jugo lo pagué yo.', 'El que perdía barría la cancha. Quedó muy bien barrida, gracias.') },
    ] },
  { id: 'otro-yo', de: 'casa', firma: 'Tu hermana', cuando: 'semana', una: true, si: (m) => ya(m) && m.va > 100,
    texto: (m) => `En la ciudad hay otro ${m.apellido}, que arregla lavadoras. A él le llegan tus cartas de hinchas. A ti, las lavadoras. Ya van dos.`,
    salidas: [
      { t: 'Preséntamelo', da: { animo: 8, conf: { casa: 4 }, energia: -3 }, dice: 'Se cayeron bien. Firma mejor que tú, y te dejó la lavadora como nueva.' },
      { t: 'Ordénalo tú, por favor', da: { estado: ['mente', 3], conf: { casa: -3 } }, dice: 'Armé dos carpetas: "tenis" y "centrifugado". Tú no abras la puerta.' },
    ] },
  { id: 'ascensor', de: 'amigo', cuando: 'llegada', cada: 130, si: (m) => !!m.juegas && !m.juegas.local,
    texto: gira('El ascensor del hotel se paró entre dos pisos. Estamos tú, yo, dos rivales y una señora con un perro. El técnico viene en cuarenta minutos. ¿Qué hacemos?', 'Se cortó la luz del hotel y el ascensor quedó entre el tres y el cuatro. Vamos nosotros, el juez de silla de mañana y un mozo con una bandeja de sándwiches. ¿Qué hacemos?'),
    salidas: [
      { t: 'Campeonato de chistes', da: { conf: { amigo: 8 }, animo: 6, energia: -3 }, dice: gira('Ganó la señora, y por lejos. El perro llegó a semifinales.', 'Ganó el juez de silla, que los contó sin mover la cara. De premio se llevó el último sándwich.') },
      { t: 'Silencio, y respirar', da: { estado: ['mente', 1], conf: { amigo: -3 } }, dice: gira('Veinte minutos de calma. Los rivales no saben si meditabas o estabas enojado.', 'Solo se oía masticar. Cuando volvió la luz no quedaba ningún sándwich, y todos miraban al mozo.') },
    ] },
  { id: 'sombrero', de: 'hinchas', firma: 'Una señora de la fila 4', cuando: 'antes', cada: 110, si: (m) => !!m.contra,
    texto: gira('El señor de adelante no se saca el sombrero porque dice que te da suerte. A mí me tapa media cancha. ¿Quién tiene la razón?', 'El señor de adelante abrió un quitasol, porque dice que con sombra juegas mejor. A mí me tapa media cancha. ¿Quién tiene la razón?'),
    salidas: [
      { t: 'Él. Hoy la suerte hace falta', da: { estado: ['confianza', 1], conf: { hinchas: -3 } }, dice: gira('Vi el partido de lado. Al final yo también le pedía cosas al sombrero.', 'Me corrí a la sombra con él. Se ve la mitad, pero se está fresquito.') },
      { t: 'Usted. La cancha se ve entera', da: { conf: { hinchas: 8 } }, dice: gira('Se lo sacó con ceremonia. Debajo tenía otro, más chico.', 'Lo cerró sin reclamar. Ahora lo usa de bastón y para apuntar los piques.') },
    ] },
];

export const CARTAS: Carta[] = [...PARTIDA, ...ABAJO, ...CASA, ...CUERPO, ...GENTE, ...PLATA, ...CONFIANZA, ...EQUIPO, ...ARRIBA, ...EDAD, ...ANOS, ...PAUSA, ...LLEGADA, ...ANTES, ...DESPUES, ...PRE, ...LARGAS];
