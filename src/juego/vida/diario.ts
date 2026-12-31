import { SLAMS } from '../calendario';
import { RETIRADOS } from '../inscritos';
import { suerteDe } from '../nivel';
import { REAL } from '../puntos';
import { mio, type Temporada } from '../tour';
import { barrida, mil, mucho, porNada, version } from './prensa';
import type { Mundo, Titular } from './tipos';
import type { Recorte } from './vida';

const cabe = (n: number, l: string[]) => l.find((x) => x.length <= n) ?? l.at(-1)!, T = (...l: string[]) => cabe(56, l), B = (...l: string[]) => cabe(120, l);
const de = (m: Mundo) => m.ultimo!, GRANDES = ['slam', 'mil', 'finales'], CHICOS = ['challenger', 'futuro'], grande = (m: Mundo) => GRANDES.includes(de(m).cat), chico = (m: Mundo) => CHICOS.includes(de(m).cat);
const copa = (m: Mundo) => !!m.ultimo && de(m).gane && de(m).falta === 0, cae = (m: Mundo) => !!m.ultimo && !de(m).gane, final = (m: Mundo) => cae(m) && de(m).falta === 0, local = (m: Mundo) => !!m.juegas?.local, hito = (m: Mundo, k: string) => m.hace(`hito-${k}`) < 2, cero = (m: Mundo) => m.hizo('de-cero');
const conRival = (m: Mundo) => !!m.rival && de(m).apellido === m.rival, van = (m: Mundo) => m.contraRival.join('-'), juntos = (m: Mundo) => m.contraRival[0] + m.contraRival[1], numero = (n: number) => ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'][n] ?? `${n}`, Num = (n: number) => { const x = numero(n); return x[0].toUpperCase() + x.slice(1); };
/** "Roma", "el Challenger de Temuco", "las Finales"; y con de y en. */
const el = (m: Mundo) => (de(m).cat === 'finales' ? 'las Finales' : /^(Challenger|Futuro) |Open$/.test(de(m).torneo) ? `el ${de(m).torneo}` : de(m).torneo), del = (m: Mundo) => (el(m).startsWith('el ') ? `del ${el(m).slice(3)}` : `de ${el(m)}`), en = (m: Mundo) => `en ${el(m)}`, r = (m: Mundo) => de(m).marcador;

/** Varias redacciones de la misma portada, una por ano. El titulo y la bajada llevan la misma cantidad, para que calcen. */
const V = (...l: ((m: Mundo) => string)[]) => (m: Mundo) => l[version(m, l.length)](m);

/** Portadas del final de un torneo. Cada una lleva versiones de larga a corta y se usa la primera que cabe. peso: de 3, lo de todas las semanas, a 10, lo que se cuenta anos despues. La primera copa de la vida pesa 30, para que ninguna otra la tape. */
export const TITULARES: Titular[] = [
  // Copas
  { id: 'copa-primera', peso: 30, si: (m) => copa(m) && m.titulos === 1 && cero(m), t: (m) => T(`${m.apellido} ya tiene su primera copa`, 'La primera copa no se olvida'), baja: (m) => B(`Ganó ${el(m)} con un ${r(m)} ante ${de(m).apellido}. Dicen que durmió con ella.`, `Ganó ${el(m)}. Dicen que durmió con la copa.`) },
  { id: 'copa-slam', peso: 10, si: (m) => copa(m) && de(m).cat === 'slam',
    t: V(
      (m) => T(`${m.apellido}, campeón ${del(m)}`, `Campeón ${del(m)}`),
      (m) => T(`${m.apellido} ya es parte de la historia ${del(m)}`, `Ya es parte de la historia ${del(m)}`, 'Ya es parte de la historia'),
    ),
    baja: V(
      (m) => B(`Siete partidos, siete victorias. En la final venció a ${de(m).apellido} por ${r(m)}.`, `Siete partidos, siete victorias. La última, ante ${de(m).apellido}.`),
      (m) => B(`Dos semanas, siete rivales y ninguno pudo. El último en intentarlo fue ${de(m).apellido}: ${r(m)}.`, `Dos semanas, siete rivales y ninguno pudo. El último en intentarlo fue ${de(m).apellido}.`),
    ) },
  { id: 'copa-mil', peso: 8, si: (m) => copa(m) && de(m).cat === 'mil',
    t: V(
      (m) => T(`${m.apellido} se adueña ${del(m)}`, `Nuevo dueño ${del(m)}`),
      (m) => T(`${m.apellido} gana ${el(m)}, y no es cualquier cosa`, `Gana ${el(m)}, y no es cualquier cosa`, 'Campeón, y no es cualquier cosa'),
      (m) => T(`Semana grande de ${m.apellido} ${en(m)}`, `Semana grande de ${m.apellido}`, 'Una semana de las grandes'),
    ),
    baja: V(
      (m) => B(`Le ganó la final a ${de(m).apellido} por ${r(m)}. El martes juega otra vez: así es esto.`, `Le ganó la final a ${de(m).apellido}. El martes juega otra vez.`),
      (m) => B(`Derrotó a ${de(m).apellido} por ${r(m)}. Es de esas copas que se ponen en el living, no en la pieza.`),
      (m) => B(`Les ganó a todos, y el último fue ${de(m).apellido}: ${r(m)}. Mañana piensa dormir hasta las once.`),
    ) },
  { id: 'copa-finales', peso: 10, si: (m) => copa(m) && de(m).cat === 'finales', t: (m) => T(`Entre los ocho mejores, el mejor es ${m.apellido}`, `${m.apellido} cierra el año arriba`), baja: (m) => B(`Cerró el año levantando la copa que solo pueden jugar ocho. ${de(m).apellido} fue el último en caer.`, 'Cerró el año con la copa que solo pueden jugar ocho.') },
  { id: 'copa-media', peso: 5, si: (m) => copa(m) && !grande(m) && !chico(m),
    t: V(
      (m) => T(`${m.apellido} se queda con ${el(m)}`, `${m.apellido}, campeón`),
      (m) => T(`Domingo perfecto para ${m.apellido}`, 'Un domingo perfecto'),
      (m) => T(`${m.apellido} deja su nombre ${en(m)}`, `${m.apellido} deja su nombre en la copa`, 'Su nombre queda en la copa'),
    ),
    baja: V(
      (m) => B(`Venció a ${de(m).apellido} por ${r(m)}. ${m.titulosAno > 1 ? `Es la copa número ${m.titulosAno} del año.` : 'Es la primera copa del año.'}`, `Venció a ${de(m).apellido} por ${r(m)}.`),
      (m) => B(`Le ganó la final ${del(m)} a ${de(m).apellido}. La copa no cupo en la maleta y viaja en el asiento del lado.`, `Le ganó la final a ${de(m).apellido}. La copa no cupo en la maleta y viaja en el asiento del lado.`),
      (m) => B(`Fue ${r(m)} ante ${de(m).apellido}. El que graba la copa pidió que se lo deletrearan, letra por letra.`),
    ) },
  { id: 'copa-challenger', peso: 5, si: (m) => copa(m) && de(m).cat === 'challenger',
    t: V(
      (m) => T(`${m.apellido} gana y ya mira más arriba`, 'Gana y ya mira más arriba'),
      (m) => T(`${m.apellido} sube otro escalón`, 'Sube otro escalón'),
    ),
    baja: V(
      (m) => B(`Campeón ${del(m)}. En la final dejó atrás a ${de(m).apellido} por ${r(m)}.`, `Campeón ${del(m)}, con un ${r(m)} en la final.`),
      (m) => B(`Ganó ${el(m)} ante ${de(m).apellido}. Esa misma noche averiguó cuánto cuesta el pasaje al próximo.`, `Ganó ${el(m)}. Esa misma noche averiguó cuánto cuesta el pasaje al próximo.`),
    ) },
  { id: 'copa-futuro', peso: 5, si: (m) => copa(m) && de(m).cat === 'futuro',
    t: V(
      () => 'Copa chica, alegría enorme',
      (m) => T(`${m.apellido} es campeón, y hay seis testigos`, 'Campeón, y hay seis testigos'),
    ),
    baja: V(
      (m) => B(`${m.apellido} ganó ${el(m)}. En la tribuna había más bolsos que gente, pero gritaron todos.`, `${m.apellido} ganó ${el(m)}. Pocos en la tribuna, pero gritaron todos.`),
      (m) => B(`Ganó ${el(m)} ante ${de(m).apellido}. Uno de los seis era el señor que cierra la cancha.`, `Ganó ${el(m)}. Uno de los seis era el señor que cierra la cancha.`),
    ) },
  { id: 'copa-local', peso: 9, si: (m) => copa(m) && local(m),
    t: V(
      (m) => T(`${m.apellido} gana en casa y nadie se quiere ir`, 'Gana en casa y nadie se quiere ir'),
      (m) => T(`${m.apellido}, campeón en su propia casa`, 'Campeón en su propia casa'),
      (m) => T(`La copa se queda en casa: ganó ${m.apellido}`, 'La copa se queda en casa'),
      (m) => T(`Ganó ${m.apellido} y en su barrio cortaron la calle`, 'Ganó, y en su barrio cortaron la calle'),
    ),
    baja: V(
      (m) => B(`Campeón ${en(m)}, frente a su gente. Las luces de la cancha se apagaron dos horas tarde.`, 'Campeón frente a su gente. Las luces se apagaron dos horas tarde.'),
      (m) => B(`Ganó ${el(m)} ante ${de(m).apellido}. El abrazo con su familia duró más que el último juego.`),
      (m) => B(`Venció a ${de(m).apellido} por ${r(m)}. Medio estadio dice que fue con él al colegio. El otro medio, también.`, 'Medio estadio dice que fue con él al colegio. El otro medio, también.'),
      (m) => B(`Se llevó ${el(m)} ante ${de(m).apellido}. Su profesora de básica pidió la palabra, y se la dieron.`, `Se llevó ${el(m)}. Su profesora de básica pidió la palabra, y se la dieron.`),
    ) },
  { id: 'copa-remontada', peso: 8, si: (m) => copa(m) && de(m).remontada,
    t: V(
      () => 'Estaba perdido y terminó con la copa',
      (m) => T(`${m.apellido} regaló medio partido y ganó la copa`, 'Regaló medio partido y ganó la copa'),
    ),
    baja: V(
      (m) => B(`${m.apellido} dio vuelta la final ${del(m)} ante ${de(m).apellido}: ${r(m)}.`, `${m.apellido} dio vuelta la final ante ${de(m).apellido}: ${r(m)}.`),
      (m) => B(`Dio vuelta la final ${del(m)} ante ${de(m).apellido}: ${r(m)}. Hubo gente que volvió corriendo del estacionamiento.`, `Dio vuelta la final ante ${de(m).apellido}: ${r(m)}. Hubo gente que volvió corriendo del estacionamiento.`, `Dio vuelta la final ante ${de(m).apellido}. Hubo gente que volvió corriendo del estacionamiento.`),
    ) },
  { id: 'copa-paliza', peso: 5, si: (m) => copa(m) && barrida(de(m)),
    t: V(
      (m) => T(`Una final sin discusión: ${r(m)}`, 'Una final sin discusión'),
      (m) => T(`${m.apellido} gana la final antes del café`, 'Ganó la final antes del café'),
      (m) => T(`${m.apellido} no dejó ni las migas: ${r(m)}`, 'No dejó ni las migas'),
    ),
    baja: V(
      (m) => B(`${m.apellido} fue demasiado para ${de(m).apellido} ${en(m)}. Hubo gente que llegó tarde y se lo perdió.`, `${m.apellido} fue demasiado para ${de(m).apellido}. Algunos llegaron tarde y se lo perdieron.`),
      (m) => B(`Fue ${r(m)} ante ${de(m).apellido} ${en(m)}. El discurso duró más que el partido.`),
      (m) => B(`Ganó la final ${del(m)} en lo que dura una siesta. Lo más largo de la tarde fue la foto.`, 'Ganó la final en lo que dura una siesta. Lo más largo de la tarde fue la foto.'),
    ) },
  { id: 'copa-pornada', peso: 6, si: (m) => copa(m) && porNada(de(m)),
    t: V(
      () => 'La copa se decidió en el último juego',
      (m) => T('La final que no quería terminar'),
    ),
    baja: V(
      (m) => B(`${m.apellido} le ganó a ${de(m).apellido} por ${r(m)}. En la tribuna nadie se quedó con uñas.`),
      (m) => B(`${m.apellido} se la llevó por ${r(m)} ante ${de(m).apellido}. El juez de silla pidió quedarse sentado un rato más.`, `${m.apellido} se la llevó por ${r(m)}. El juez de silla pidió quedarse sentado un rato más.`),
    ) },
  { id: 'copa-veterano', peso: 8, si: (m) => copa(m) && m.edad > 33,
    t: V(
      (m) => T(`A los ${m.edad}, ${m.apellido} sigue levantando copas`, `Campeón a los ${m.edad}`),
      (m) => T(`${m.apellido}: ${m.edad} años y una copa nueva`, `${m.edad} años y una copa nueva`),
    ),
    baja: V(
      (m) => B(`Ganó ${el(m)}. Consultado por el secreto, contestó: "Hielo".`),
      (m) => B(`En la final dejó atrás a ${de(m).apellido} por ${r(m)}. Celebró con moderación, por la espalda.`),
    ) },
  { id: 'copa-juvenil', peso: 8, si: (m) => copa(m) && m.edad < 20,
    t: V(
      (m) => T(`Tiene ${m.edad} años y ya hay que hacerle espacio`),
      (m) => T(`${m.apellido}, ${m.edad} años, campeón`, `Campeón a los ${m.edad}`),
    ),
    baja: V(
      (m) => B(`${m.apellido} ganó ${el(m)}. ${cero(m) ? 'En su casa están felices, y piden que ordene la pieza.' : 'Los grandes ya preguntan de dónde salió.'}`),
      (m) => B(`Ganó ${el(m)}. Para la foto con la copa le prestaron un peine.`),
    ) },
  { id: 'copa-dos', peso: 6, si: (m) => copa(m) && m.titulosAno === 2,
    t: V(
      (m) => T(`${m.apellido} repite: segunda copa del año`, 'Segunda copa del año'),
      (m) => T(`${m.apellido} ya tiene dos: una para cada mano`, 'Dos copas: una para cada mano'),
    ),
    baja: V(
      (m) => B(`Ahora fue ${en(m)}, por ${r(m)}. Una puede ser suerte. Dos ya es costumbre.`),
      (m) => B(`Ganó ${el(m)} ante ${de(m).apellido}, su segundo título del año. El fotógrafo le pidió que trajera las dos.`, `Con ${el(m)} van dos títulos este año. El fotógrafo le pidió que trajera las dos.`),
    ) },
  { id: 'copa-varias', peso: 7, si: (m) => copa(m) && m.titulosAno > 3,
    t: V(
      (m) => T(`${m.apellido} ya no sabe dónde poner las copas`, 'Ya no sabe dónde poner las copas'),
      (m) => T(`Otra más para ${m.apellido}`, 'Otra más'),
      (m) => T(`${m.apellido} colecciona domingos`, 'Colecciona domingos'),
    ),
    baja: V(
      (m) => B(`Con ${el(m)} suma ${numero(m.titulosAno)} en el año. El carpintero del barrio está feliz.`),
      (m) => B(`Ganó ${el(m)} y van ${numero(m.titulosAno)} copas en el año. El que graba los nombres ya se sabe el suyo de memoria.`, `Van ${numero(m.titulosAno)} copas en el año. El que graba los nombres ya se sabe el suyo de memoria.`),
      (m) => B(`Con ${el(m)} van ${numero(m.titulosAno)} títulos este año. En los hoteles ya le reservan una repisa.`, `Van ${numero(m.titulosAno)} títulos este año. En los hoteles ya le reservan una repisa.`),
    ) },
  { id: 'copa-rival', peso: 10, si: (m) => copa(m) && conRival(m),
    t: V(
      (m) => T(`Copa y última palabra: ${m.apellido} vence a ${m.rival}`, `La copa y la última palabra: vence a ${m.rival}`, 'La copa y la última palabra'),
      (m) => T(`${m.apellido} gana la copa, y se la gana a ${m.rival}`, `Gana la copa, y se la gana a ${m.rival}`, 'Gana la copa, y a quien quería'),
    ),
    baja: V(
      (m) => B(`Se cruzaron en la final ${del(m)} y fue ${r(m)}. Entre ellos van ${van(m)}.`),
      (m) => B(`La final ${del(m)} terminó ${r(m)}. Van ${van(m)}, y esta vale por dos.`),
    ) },
  { id: 'copa-sorpresa', peso: 9, si: (m) => copa(m) && de(m).sorpresa > 0.35, t: (m) => T(`Nadie lo vio venir: ${m.apellido} es campeón`, 'Campeón, y nadie lo vio venir'), baja: (m) => B(`Le ganó la final ${del(m)} a ${de(m).apellido}, que era el favorito de todos. De casi todos.`, `Le ganó la final a ${de(m).apellido}, el favorito de casi todos.`) },
  { id: 'copa-redonda', peso: 9, si: (m) => copa(m) && cero(m) && m.titulos > 9 && m.titulos % 5 === 0,
    t: V(
      (m) => T(`${m.apellido} llega a ${m.titulos} títulos`, `Título número ${m.titulos}`),
      (m) => T(`${m.apellido} y sus ${m.titulos} títulos`, `${m.titulos} títulos, y contando`),
    ),
    baja: V(
      (m) => B(`El número redondo cayó ${en(m)}, ante ${de(m).apellido}. Ya hay que contarlas dos veces.`),
      (m) => B(`El último fue ${en(m)}, ante ${de(m).apellido}. En su casa ya sacaron los libros de la repisa.`),
    ) },
  { id: 'copa-solo', peso: 7, si: (m) => copa(m) && !m.equipo.entrenador && !m.equipo.preparador && !m.equipo.kine, t: () => 'Campeón, y sin nadie en el palco', baja: (m) => B(`${m.apellido} ganó ${el(m)} viajando solo. Buscó a quién abrazar, abrazó al juez de silla y llamó a su profe.`, `${m.apellido} ganó viajando solo. Abrazó al juez de silla y llamó a su profe.`) },
  { id: 'copa-pobre', peso: 8, si: (m) => copa(m) && m.pobre, t: (m) => T(`Con lo justo para el pasaje, ${m.apellido} es campeón`, 'Con lo justo para el pasaje, y campeón'), baja: (m) => B(`Ganó ${el(m)} y el cheque alcanza para seguir viajando. Esta noche se come con postre.`) },
  { id: 'copa-abajo', peso: 9, si: (m) => copa(m) && chico(m) && m.mejor < 70, t: (m) => T(`${m.apellido} vuelve a ganar, lejos de las cámaras`, 'Vuelve a ganar, lejos de las cámaras'), baja: (m) => B(`Fue ${m.mejor} del mundo y hoy celebra ${en(m)}. "Había echado de menos esto", dijo.`) },
  { id: 'copa-pasto', peso: 6, si: (m) => copa(m) && m.juegas?.sup === 'pasto',
    t: V(
      (m) => T(`${m.apellido} corta el pasto y levanta la copa`, 'Corta el pasto y levanta la copa'),
      (m) => T(`${m.apellido} gana donde la pelota no salta`, 'Gana donde la pelota no salta'),
    ),
    baja: V(
      (m) => B(`Ganó ${el(m)} sobre la cancha más rápida del año. ${de(m).apellido} todavía busca la pelota.`),
      (m) => B(`Le ganó la final ${del(m)} a ${de(m).apellido}. Se llevó la copa y las rodillas verdes.`),
    ) },
  { id: 'copa-arcilla', peso: 5, si: (m) => copa(m) && m.juegas?.sup === 'arcilla' && !grande(m),
    t: V(
      () => 'Los calcetines, para la basura. La copa, no',
      (m) => T(`${m.apellido} levanta la copa y una nube de polvo`, 'Una copa y una nube de polvo'),
    ),
    baja: V(
      (m) => B(`${m.apellido} ganó ${el(m)} con arcilla hasta en las orejas. Final ante ${de(m).apellido}: ${r(m)}.`, `${m.apellido} ganó ${el(m)} con arcilla hasta en las orejas.`),
      (m) => B(`Ganó ${el(m)} sobre arcilla, ante ${de(m).apellido}. En la foto no se distingue la polera del piso.`, `Ganó ${el(m)} sobre arcilla. En la foto no se distingue la polera del piso.`),
    ) },
  { id: 'copa-uno', peso: 7, si: (m) => copa(m) && m.puesto === 1,
    t: V(
      () => 'El número uno jugó como número uno',
      (m) => T('El de siempre, otra vez'),
    ),
    baja: V(
      (m) => B(`${m.apellido} se llevó ${el(m)}. Los demás ya preguntan en qué semana descansa.`),
      (m) => B(`${m.apellido} ganó ${el(m)} ante ${de(m).apellido}. Es el uno, y se le nota hasta en cómo pide la toalla.`, `${m.apellido} ganó ${el(m)}. Es el uno, y se le nota hasta en cómo pide la toalla.`),
    ) },
  { id: 'copa-vuelta', peso: 9, si: (m) => copa(m) && m.hace('hito-vuelta') < 7,
    t: V(
      () => 'De la camilla a la copa',
      (m) => T(`${m.apellido} volvió, y volvió campeón`, 'Volvió, y volvió campeón'),
    ),
    baja: V(
      (m) => B(`Hace poco ${m.apellido} no podía jugar. Hoy es campeón ${del(m)}.`),
      (m) => B(`Ganó ${el(m)} a poco de volver de la lesión. El doctor pidió salir en la foto.`),
    ) },
  // Finales perdidas
  { id: 'final-grande', peso: 8, si: (m) => final(m) && grande(m),
    t: V(
      () => 'A un partido de la gloria',
      (m) => T(`${m.apellido} pierde la final y avisa: "Vuelvo"`, 'Pierde la final y avisa: "Vuelvo"'),
      (m) => T(`Finalista ${del(m)}, y con ganas de otra`, 'Finalista, y con ganas de otra'),
    ),
    baja: V(
      (m) => B(`${m.apellido} perdió la final ${del(m)} con ${de(m).apellido} por ${r(m)}. Se quedó hasta el último a firmar.`, `${m.apellido} perdió la final con ${de(m).apellido} por ${r(m)}. Se quedó a firmar.`),
      (m) => B(`${de(m).apellido} le ganó ${en(m)} por ${r(m)}. La gente aplaudió como si ya hubiera vuelto.`, `${de(m).apellido} le ganó por ${r(m)}. La gente aplaudió como si ya hubiera vuelto.`),
      (m) => B(`${de(m).apellido} ganó por ${r(m)}. ${m.apellido} miró la copa un buen rato, como quien mira una vitrina.`, `${m.apellido} miró la copa un buen rato, como quien mira una vitrina.`),
    ) },
  { id: 'final-chica', peso: 5, si: (m) => final(m) && !grande(m),
    t: V(
      (m) => T(`${m.apellido} vuelve a casa con la bandeja`, 'Vuelve a casa con la bandeja'),
      (m) => T(`${m.apellido} quedó a un partido de la copa`, 'A un partido de la copa'),
      (m) => T(`${m.apellido}, segundo y con buena cara`, 'Segundo, y con buena cara'),
    ),
    baja: V(
      (m) => B(`${de(m).apellido} le ganó la final ${del(m)} por ${r(m)}. "Sirve para los sándwiches", dijo.`, `${de(m).apellido} le ganó la final. "Sirve para los sándwiches", dijo.`),
      (m) => B(`Perdió la final ${del(m)} con ${de(m).apellido}: ${r(m)}. La copa la vio de cerca, y dice que brilla.`, `Perdió la final con ${de(m).apellido}. La copa la vio de cerca, y dice que brilla.`),
      (m) => B(`Cayó en la final ${del(m)} ante ${de(m).apellido}: ${r(m)}. El discurso le salió mejor que el partido.`, `Cayó en la final ante ${de(m).apellido}. El discurso le salió mejor que el partido.`),
    ) },
  { id: 'final-rival', peso: 10, si: (m) => final(m) && conRival(m),
    t: V(
      (m) => T(`${m.rival} le quita la final a ${m.apellido}`, `Otra vez ${m.rival}, y en la final`),
      (m) => T(`La copa fue para ${m.rival}`),
    ),
    baja: V(
      (m) => B(`Fue ${r(m)} ${en(m)}. Entre los dos van ${van(m)}, y nadie cree que esto termine aquí.`, `Fue ${r(m)}. Entre los dos van ${van(m)}, y esto no termina aquí.`),
      (m) => B(`Le ganó a ${m.apellido} por ${r(m)} ${en(m)}. Van ${van(m)}, y la revancha ya tiene público.`, `Le ganó a ${m.apellido} por ${r(m)}. Van ${van(m)}, y la revancha ya tiene público.`),
    ) },
  { id: 'final-pornada', peso: 7, si: (m) => final(m) && porNada(de(m)),
    t: V(
      () => 'Una final que se fue por un solo juego',
      (m) => T('La final se decidió por un pelo'),
    ),
    baja: V(
      (m) => B(`${m.apellido} y ${de(m).apellido} llegaron iguales al final ${en(m)}. Ganó el otro.`, `${m.apellido} y ${de(m).apellido} llegaron iguales al final. Ganó el otro.`),
      (m) => B(`${de(m).apellido} le ganó a ${m.apellido} por ${r(m)} ${en(m)}. La red todavía pide disculpas.`, `${de(m).apellido} le ganó a ${m.apellido} por ${r(m)}. La red todavía pide disculpas.`),
    ) },
  { id: 'final-local', peso: 8, si: (m) => final(m) && local(m), t: () => 'El aplauso más largo fue para el segundo', baja: (m) => B(`${m.apellido} perdió la final en su país y la gente no se movió de su asiento en diez minutos.`) },
  // Llegar lejos
  { id: 'semi-grande', peso: 7, si: (m) => cae(m) && de(m).falta === 1 && grande(m),
    t: V(
      (m) => T(`${m.apellido} se queda a un paso de la final`, 'A un paso de la final'),
      (m) => T(`A ${m.apellido} le faltó un partido para el domingo`, 'Le faltó un partido para el domingo'),
      (m) => T(`Una gran semana de ${m.apellido}, menos el final`, 'Una gran semana, menos el final'),
    ),
    baja: V(
      (m) => B(`Lo frenó ${de(m).apellido} en semifinales ${del(m)}: ${r(m)}. Se va con la semana hecha.`, `Lo frenó ${de(m).apellido} en semifinales. Se va con la semana hecha.`),
      (m) => B(`Perdió la semifinal ${del(m)} con ${de(m).apellido} por ${r(m)}. La final la va a ver por la tele, con los pies arriba.`, `Perdió la semifinal con ${de(m).apellido} por ${r(m)}. La final la va a ver por la tele.`),
      (m) => B(`Cayó en semifinales ${del(m)} ante ${de(m).apellido}. En la red se dijeron algo, y ninguno quiso contar qué.`, `Cayó en semifinales ante ${de(m).apellido}. En la red se dijeron algo, y ninguno quiso contar qué.`),
    ) },
  { id: 'cuartos-slam', peso: 7, si: (m) => cae(m) && de(m).falta === 2 && de(m).cat === 'slam' && m.puesto > 8, t: (m) => T(`${m.apellido}, entre los ocho mejores ${del(m)}`, `Entre los ocho mejores ${del(m)}`), baja: (m) => B(`Se despidió ante ${de(m).apellido} en cuartos de final. Dos semanas que no se le van a olvidar.`) },
  { id: 'quien-es', peso: 9, si: (m) => cae(m) && de(m).falta < 4 && grande(m) && m.puesto > 60 && m.mejor > 45, t: (m) => T(`¿Quién es ${m.apellido}? Ya no hace falta preguntar`, '¿Quién es? Ya no hace falta preguntar'), baja: (m) => B(`Llegó hasta ${de(m).ronda} ${del(m)} viniendo de muy atrás. El cuadro entero aprendió su apellido.`, `Llegó hasta ${de(m).ronda}. El cuadro entero aprendió su apellido.`) },
  { id: 'veterano-lejos', peso: 6, si: (m) => cae(m) && m.edad > 34 && de(m).falta < 3 && !chico(m),
    t: V(
      (m) => T(`¿Años? ${m.edad}. ¿Ganas? Todas`),
      (m) => T(`A los ${m.edad}, ${m.apellido} sigue dando trabajo`, `A los ${m.edad}, sigue dando trabajo`),
    ),
    baja: V(
      (m) => B(`${m.apellido} llegó hasta ${de(m).ronda} ${del(m)}. Perdió con ${de(m).apellido}, que tuvo que correr harto.`, `${m.apellido} llegó hasta ${de(m).ronda}. ${de(m).apellido} tuvo que correr harto.`),
      (m) => B(`Se despidió en ${de(m).ronda} ${del(m)}. ${de(m).apellido} terminó acalambrado. Él, con hambre.`, `Se despidió en ${de(m).ronda}. ${de(m).apellido} terminó acalambrado. Él, con hambre.`),
    ) },
  { id: 'juvenil-lejos', peso: 5, si: (m) => cae(m) && m.edad < 20 && de(m).falta < 2 && de(m).cat !== 'futuro', t: V((m) => T(m.titulos ? `${m.edad} años, y otra vez cerca de la copa` : `${m.edad} años y la semana de su vida`), (m) => T(m.titulos ? `A los ${m.edad} ya no es promesa: es problema` : `Tiene ${m.edad} años y ninguna timidez`)), baja: (m) => { const x = cero(m) ? 'El lunes, dice su mamá, hay que estudiar.' : 'El lunes, a entrenar a la misma hora de siempre.'; return B(`${m.apellido} llegó hasta ${de(m).ronda} ${del(m)}. ${x}`, `${m.apellido} llegó hasta ${de(m).ronda}. ${x}`); } },
  // Batacazos. Las marcas hito- las pone hitos(e)
  { id: 'batacazo', peso: 7, si: (m) => cae(m) && !chico(m) && m.hace('hito-sorpresa') < 1,
    t: V(
      (m) => T(`La sorpresa de la semana se llama ${m.apellido}`, 'La sorpresa de la semana'),
      (m) => T(`¿De dónde salió ${m.apellido}? De entrenar`, '¿De dónde salió? De entrenar'),
    ),
    baja: V(
      (m) => B(`Dejó afuera a un favorito ${en(m)} y llegó hasta ${de(m).ronda}. En la lista de candidatos no lo había puesto nadie.`, `Dejó afuera a un favorito y llegó hasta ${de(m).ronda}. No lo esperaba nadie.`),
      (m) => B(`Sacó a un candidato ${en(m)} y llegó hasta ${de(m).ronda}. La semana había empezado sin cámaras.`, `Sacó a un candidato y llegó hasta ${de(m).ronda}. La semana había empezado sin cámaras.`),
    ) },
  { id: 'batacazo-diez', peso: 9, si: (m) => cae(m) && m.hace('hito-bota') < 1,
    t: V(
      (m) => T(`${m.apellido} dejó afuera a uno de los diez mejores`, 'Dejó afuera a uno de los diez mejores'),
      (m) => T(`Uno de los diez mejores se topó con ${m.apellido}`, 'Uno de los diez mejores tuvo mala suerte'),
    ),
    baja: V(
      (m) => B(`Fue ${en(m)}. Es ${mil(m.puesto)} del mundo y esta semana jugó como si el ranking fuera de otro.`),
      (m) => B(`Quedó afuera ${en(m)}, y no fue casualidad. ${m.apellido} es ${mil(m.puesto)} del mundo, por ahora.`),
    ) },
  { id: 'batacazo-uno', peso: 10, si: (m) => !!m.ultimo && m.hace('hito-rey') < 1,
    t: V(
      (m) => T(`${m.apellido} le ganó al mejor del mundo`, 'Le ganó al mejor del mundo'),
      (m) => T(`Sí, leíste bien: ${m.apellido} le ganó al uno`, 'Sí, leíste bien: le ganó al número uno'),
    ),
    baja: V(
      (m) => B(`Pasó ${en(m)} y hay testigos. Uno todavía guarda la entrada, por si alguien no le cree.`),
      (m) => B(`Fue ${en(m)}. Dejaron el marcador prendido un rato más, para los que no lo podían creer.`),
    ) },
  // Caidas
  { id: 'cae-favorito', peso: 5, si: (m) => cae(m) && de(m).sorpresa < -0.45 && de(m).falta > 0,
    t: V(
      (m) => T(`${de(m).apellido} le arruina la semana a ${m.apellido}`, `${de(m).apellido} arruina los planes de todos`),
      (m) => T(`${m.apellido} se va temprano y el cuadro respira`, 'El favorito se va temprano y el cuadro respira'),
      (m) => T(`¿${de(m).apellido}? Sí, ${de(m).apellido}`, 'La sorpresa tiene apellido'),
      (m) => T(`Día libre inesperado para ${m.apellido}`, 'Un día libre que no estaba en los planes'),
    ),
    baja: V(
      (m) => B(`Era el favorito y se fue en ${de(m).ronda} ${del(m)}. El hotel estaba pagado hasta el domingo.`, `Era el favorito y se fue en ${de(m).ronda}. El hotel estaba pagado hasta el domingo.`),
      (m) => B(`Lo sacó ${de(m).apellido} en ${de(m).ronda} ${del(m)}. En la sala de prensa hubo que borrar tres notas ya escritas.`, `Lo sacó ${de(m).apellido} en ${de(m).ronda}. En la sala de prensa borraron tres notas ya escritas.`, `Lo sacó ${de(m).apellido}. En la sala de prensa borraron tres notas ya escritas.`),
      (m) => B(`Le ganó a ${m.apellido}, que era el candidato, en ${de(m).ronda} ${del(m)}. El chofer del domingo tuvo que venir antes.`, `Le ganó a ${m.apellido}, que era el candidato. El chofer del domingo tuvo que venir antes.`),
      (m) => B(`Perdió con ${de(m).apellido} en ${de(m).ronda} ${del(m)}. Mañana la ciudad gana un turista.`, `Perdió con ${de(m).apellido} en ${de(m).ronda}. Mañana la ciudad gana un turista.`),
    ) },
  { id: 'cae-slam', peso: 5, si: (m) => cae(m) && de(m).cat === 'slam' && de(m).falta > 5 && !local(m),
    t: V(
      () => 'Un viaje largo para un solo partido',
      (m) => T(`Visita corta de ${m.apellido}`, 'Una visita corta'),
      (m) => T(`La maleta de ${m.apellido} ni se alcanzó a abrir`, 'La maleta ni se alcanzó a abrir'),
    ),
    baja: V(
      (m) => B(`${m.apellido} se despidió ${del(m)} en la primera ronda, ante ${de(m).apellido}: ${r(m)}.`, `${m.apellido} se despidió en la primera ronda ante ${de(m).apellido}.`),
      (m) => B(`${de(m).apellido} le ganó en la primera ronda ${del(m)}. Alcanzó a conocer el comedor, que dicen que es bueno.`, `${de(m).apellido} le ganó en la primera ronda. Alcanzó a conocer el comedor, que dicen que es bueno.`),
      (m) => B(`Perdió en la primera ronda ${del(m)} con ${de(m).apellido}. Vuelve con los regalos comprados en el aeropuerto.`, `Perdió en la primera ronda con ${de(m).apellido}. Vuelve con regalos del aeropuerto.`),
    ) },
  { id: 'cae-local', peso: 6, si: (m) => cae(m) && local(m) && de(m).falta > 2,
    t: V(
      () => 'La fiesta en casa duró poco',
      (m) => T('Se acabó pronto la semana en casa'),
      (m) => T(`Silencio en la tribuna: pierde ${m.apellido}`, 'Silencio en la tribuna'),
    ),
    baja: V(
      (m) => B(`${m.apellido} perdió con ${de(m).apellido} frente a su gente. Los helados se vendieron igual.`),
      (m) => B(`${de(m).apellido} dejó afuera a ${m.apellido} delante de su familia. Ocupaban tres filas, y se fueron a comer todos juntos.`, `${de(m).apellido} lo dejó afuera delante de su familia. Ocupaban tres filas, y se fueron a comer todos juntos.`),
      (m) => B(`${de(m).apellido} le ganó en ${de(m).ronda} ${del(m)}. Al final igual lo despidieron de pie.`, `${de(m).apellido} le ganó en ${de(m).ronda}. Al final igual lo despidieron de pie.`),
    ) },
  { id: 'local-digno', peso: 7, si: (m) => cae(m) && local(m) && de(m).falta > 0 && de(m).falta < 3,
    t: V(
      (m) => T(`Perdió ${m.apellido}, pero aquí nadie se fue antes`, 'Perdió, pero aquí nadie se fue antes'),
      (m) => T(`${m.apellido} perdió y la gente pidió otra`, 'Perdió, y la gente pidió otra'),
      (m) => T(`Aplausos de pie para ${m.apellido}, aunque perdió`, 'Aplausos de pie, aunque perdió'),
    ),
    baja: V(
      (m) => B(`Llegó hasta ${de(m).ronda} en su país. ${de(m).apellido} ganó por ${r(m)} y también se llevó aplausos.`, `Llegó hasta ${de(m).ronda} en su país, y la gente se quedó.`),
      (m) => B(`Cayó con ${de(m).apellido} en ${de(m).ronda} ${del(m)}. Dio una vuelta entera a la cancha para despedirse.`, `Cayó con ${de(m).apellido} en ${de(m).ronda}. Dio una vuelta entera a la cancha para despedirse.`),
      (m) => B(`${de(m).apellido} lo sacó en ${de(m).ronda} ${del(m)}. A la salida, un niño le pasó su jugo para el camino.`, `${de(m).apellido} lo sacó en ${de(m).ronda}. Un niño le pasó su jugo para el camino.`),
    ) },
  { id: 'cae-racha', peso: 4, si: (m) => cae(m) && m.racha < -2 && m.racha > -6,
    t: V(
      (m) => T(`${m.apellido} busca la salida: van ${numero(-m.racha)} derrotas`, `${Num(-m.racha)} derrotas seguidas`),
      (m) => T(`${m.apellido} sigue esperando su semana`, 'Sigue esperando su semana'),
      (m) => T(`Otro viaje corto para ${m.apellido}`, 'Otro viaje corto'),
    ),
    baja: V(
      (m) => B(`Ahora fue ante ${de(m).apellido} ${en(m)}. Entrena más que nunca, dicen los que lo ven.`, `Ahora fue ante ${de(m).apellido}. Entrena más que nunca, dicen los que lo ven.`),
      (m) => B(`Perdió con ${de(m).apellido} ${en(m)} y van ${numero(-m.racha)} seguidas. Juega mejor de lo que dice el marcador.`, `Van ${numero(-m.racha)} derrotas seguidas. Juega mejor de lo que dice el marcador.`),
      (m) => B(`Cayó con ${de(m).apellido} ${en(m)}: ${numero(-m.racha)} seguidas. A la mañana siguiente ya estaba entrenando.`, `Cayó con ${de(m).apellido}: ${numero(-m.racha)} seguidas. A la mañana siguiente ya estaba entrenando.`),
    ) },
  { id: 'cae-racha-larga', peso: 7, si: (m) => cae(m) && m.racha < -5,
    t: V(
      (m) => T(`${Num(-m.racha)} partidos sin buenas noticias para ${m.apellido}`, `${Num(-m.racha)} derrotas y contando`),
      (m) => T(`${m.apellido} sigue jugando, que es lo importante`, 'Sigue jugando, que es lo importante'),
    ),
    baja: V(
      () => 'Todos los que están arriba pasaron por esto. Falta un partido, uno solo, para cambiar de tema.',
      (m) => B(`Van ${numero(-m.racha)} sin ganar. Este diario le guarda la portada para cuando vuelva, y va a volver.`),
    ) },
  { id: 'cae-paliza', peso: 3, si: (m) => cae(m) && barrida(de(m)) && de(m).falta < 5,
    t: V(
      (m) => T(`${m.apellido} no alcanzó ni a sacarse el buzo`, 'No alcanzó ni a sacarse el buzo'),
      (m) => T(`Un partido corto y un día largo para ${m.apellido}`, 'Un partido corto y un día muy largo'),
      (m) => T(`${de(m).apellido} andaba con apuro`, 'El rival andaba con apuro'),
      (m) => T(`Hoy no era el día de ${m.apellido}`, 'Hoy no era el día'),
    ),
    baja: V(
      (m) => B(`${de(m).apellido} ganó por ${r(m)} ${en(m)}. Mañana será otro día, por suerte.`),
      (m) => B(`Cayó por ${r(m)} ante ${de(m).apellido} ${en(m)}. Cuando volvió al hotel, su almuerzo todavía estaba tibio.`, `Cayó por ${r(m)} ante ${de(m).apellido}. Cuando volvió, su almuerzo todavía estaba tibio.`),
      (m) => B(`Le ganó a ${m.apellido} por ${r(m)} ${en(m)}. El pasapelotas del fondo no alcanzó a tocar ninguna.`, `Le ganó a ${m.apellido} por ${r(m)}. El pasapelotas del fondo no alcanzó a tocar ninguna.`),
      (m) => B(`Fue ${r(m)} ante ${de(m).apellido} ${en(m)}. Pidió que la próxima pregunta fuera sobre el clima.`, `Fue ${r(m)} ante ${de(m).apellido}. Pidió que la próxima pregunta fuera sobre el clima.`),
    ) },
  { id: 'cae-dobles', peso: 7, si: (m) => cae(m) && mucho.dobles(de(m)) && de(m).dobles > 3,
    t: V(
      (m) => T(`${Num(de(m).dobles)} dobles faltas y a la casa`),
      (m) => T(`El saque de ${m.apellido} pidió vacaciones`, 'El saque pidió vacaciones'),
    ),
    baja: V(
      (m) => B(`${m.apellido} se peleó con su saque ${en(m)}. Ganó el saque, y también ${de(m).apellido}.`),
      (m) => B(`Cometió ${numero(de(m).dobles)} dobles faltas ante ${de(m).apellido} ${en(m)}. El lunes hay reunión con la pelota.`, `Cometió ${numero(de(m).dobles)} dobles faltas ante ${de(m).apellido}. El lunes hay reunión con la pelota.`),
    ) },
  { id: 'cae-chances', peso: 6, si: (m) => cae(m) && mucho.chances(de(m)) && de(m).chances > 3, t: (m) => T(`${Num(de(m).chances)} llaves y la puerta no se abrió`), baja: (m) => B(`${m.apellido} tuvo ${de(m).chances} puntos de quiebre ante ${de(m).apellido} y se le escaparon casi todos.`) },
  { id: 'cae-pornada', peso: 4, si: (m) => cae(m) && porNada(de(m)) && de(m).falta > 0 && de(m).falta < 4,
    t: V(
      () => 'Por un juego, un solo juego',
      (m) => T('Tan cerca que todavía lo está jugando'),
    ),
    baja: V(
      (m) => B(`${m.apellido} quedó afuera ${del(m)} en ${de(m).ronda}. ${de(m).apellido} ganó por ${r(m)}.`, `${m.apellido} quedó afuera en ${de(m).ronda}, por ${r(m)}.`),
      (m) => B(`${m.apellido} perdió ${r(m)} con ${de(m).apellido} en ${de(m).ronda} ${del(m)}. Con un par de pelotas más adentro, esta nota era otra.`, `${m.apellido} perdió ${r(m)} con ${de(m).apellido} en ${de(m).ronda}. Con un par de pelotas más adentro, esta nota era otra.`, `${m.apellido} perdió ${r(m)} con ${de(m).apellido}. Con un par de pelotas más adentro, esta nota era otra.`),
    ) },
  { id: 'fin-racha', peso: 7, si: (m) => cae(m) && hito(m, 'corte'),
    t: V(
      (m) => T(`Alguien tenía que frenar a ${m.apellido}`, 'Alguien tenía que frenarlo'),
      (m) => T(`Se acabó la cuerda: ${m.apellido} vuelve a perder`, 'Se acabó la cuerda'),
      (m) => T(`También se puede perder, descubre ${m.apellido}`, 'También se puede perder'),
    ),
    baja: V(
      (m) => B(`Venía ganando todo hasta que apareció ${de(m).apellido} ${en(m)}. Fin de la racha.`),
      (m) => B(`${de(m).apellido} cortó la seguidilla ${en(m)}. ${m.apellido} ya no se acordaba de cómo era perder.`, `${de(m).apellido} cortó la seguidilla. ${m.apellido} ya no se acordaba de cómo era perder.`),
      (m) => B(`Llevaba semanas sin caer hasta ${de(m).ronda} ${del(m)}, ante ${de(m).apellido}. Al vestuario entró silbando igual.`, `Llevaba semanas sin caer, hasta hoy ante ${de(m).apellido}. Al vestuario entró silbando igual.`),
    ) },
  // Rachas y numeros
  { id: 'racha', peso: 8, si: (m) => !!m.ultimo && de(m).gane && m.racha > 7,
    t: V(
      (m) => T(`${m.racha} seguidas: ${m.apellido} no se despeina`, `${m.racha} victorias seguidas`),
      (m) => T(`${m.apellido} se olvidó de perder: van ${m.racha}`, `Se olvidó de perder: van ${m.racha}`),
      (m) => T(`¿Quién le gana a ${m.apellido}? Van ${m.racha}`, `¿Quién le gana? Van ${m.racha}`),
    ),
    baja: V(
      (m) => B(`La última, ante ${de(m).apellido} ${en(m)}. El próximo rival ya pidió ver los videos.`),
      (m) => B(`Ganó también ${en(m)}, con ${de(m).apellido} al frente. En el vestuario ya le hacen espacio para pasar.`, `Ganó también ${en(m)}. En el vestuario ya le hacen espacio para pasar.`),
      (m) => B(`${de(m).apellido} probó de todo ${en(m)} y tampoco resultó. Se reciben ideas.`, `${de(m).apellido} probó de todo y tampoco resultó. Se reciben ideas.`),
    ) },
  { id: 'lluvia-aces', peso: 6, si: (m) => !!m.ultimo && mucho.aces(de(m)) && de(m).aces > 3, t: (m) => T(`${Num(de(m).aces)} aces y un rival mirando`), baja: (m) => B(`${m.apellido} sacó como nunca ${en(m)}. El radar terminó más cansado que ${de(m).apellido}.`) },
  { id: 'punto-largo', peso: 6, si: (m) => !!m.ultimo && mucho.larga(de(m)) && de(m).larga > 29, t: (m) => T(`El punto de los ${de(m).larga} golpes`), baja: (m) => B(`${m.apellido} y ${de(m).apellido} jugaron el punto de la semana ${en(m)}. Los pasapelotas se sentaron.`, `${m.apellido} y ${de(m).apellido} jugaron el punto de la semana.`) },
  // El rival y el amigo
  { id: 'rival-gana', peso: 8, si: (m) => cae(m) && conRival(m) && de(m).falta > 0,
    t: V(
      (m) => (m.contraRival[1] > 1 ? T(`${m.rival} le gana otra a ${m.apellido}`, `Otra para ${m.rival}`) : T(`${m.rival} se queda con el duelo`)),
      (m) => T(`Esta vez fue para ${m.rival}`),
    ),
    baja: V(
      (m) => B(`Van ${van(m)} después de ${de(m).ronda} ${del(m)}. Los dos dicen que es un partido más. Nadie les cree.`, `Van ${van(m)}. Los dos dicen que es un partido más. Nadie les cree.`),
      (m) => B(`Le ganó a ${m.apellido} en ${de(m).ronda} ${del(m)} por ${r(m)}. Van ${van(m)}, y ya preguntan cuándo es la próxima.`, `Le ganó a ${m.apellido} por ${r(m)}. Van ${van(m)}, y ya preguntan cuándo es la próxima.`),
    ) },
  { id: 'rival-pierde', peso: 7, si: (m) => cae(m) && !!m.rival && !conRival(m) && m.hace('rv-gane') < 1,
    t: V(
      (m) => T(`${m.apellido} le ganó a ${m.rival}, y de eso se habló`, `Le ganó a ${m.rival}, y de eso se habló`),
      (m) => T(`${m.apellido} perdió el torneo y ganó la conversación`, 'Perdió el torneo y ganó la conversación'),
      (m) => T(`Para ${m.apellido}, la semana ya valió la pena`, 'La semana ya valió la pena'),
    ),
    baja: V(
      (m) => B(`Después perdió en ${de(m).ronda} con ${de(m).apellido}. En la calle solo preguntan por el otro partido: van ${van(m)}.`, `Después perdió en ${de(m).ronda}, pero preguntan por el otro partido: van ${van(m)}.`),
      (m) => B(`Cayó con ${de(m).apellido} en ${de(m).ronda}, pero antes había sacado a ${m.rival}. Entre los dos van ${van(m)}.`, `Cayó en ${de(m).ronda}, pero antes había sacado a ${m.rival}. Entre los dos van ${van(m)}.`),
      (m) => B(`Sacó a ${m.rival} y después se despidió en ${de(m).ronda}, ante ${de(m).apellido}. Con su rival de siempre van ${van(m)}.`, `Sacó a ${m.rival} y se despidió en ${de(m).ronda}. Entre los dos van ${van(m)}.`),
    ) },
  { id: 'rival-iguales', peso: 9, si: (m) => !!m.ultimo && conRival(m) && m.contraRival[0] === m.contraRival[1] && juntos(m) > 3, t: (m) => T(`${m.apellido} y ${m.rival}: ${van(m)} y sin ganas de parar`, `${van(m)} y sin ganas de parar`), baja: (m) => B(`Quedaron iguales ${en(m)}. Si se cruzan de nuevo, conviene comprar la entrada temprano.`) },
  { id: 'amigo', peso: 9, si: (m) => !!m.ultimo && de(m).apellido === m.amigo,
    t: V(
      (m) => T(`Un abrazo y uno que sigue: ${m.apellido} y ${m.amigo}`, 'Un abrazo, y sigue uno solo'),
      (m) => T('Amigos en el hotel, rivales en la cancha'),
    ),
    baja: V(
      (m) => B(`Viajan juntos todo el año y les tocó cruzarse ${en(m)}. Fue ${r(m)}. La comida la paga el que ganó.`, `Viajan juntos y les tocó cruzarse. Fue ${r(m)}. Paga la comida el que ganó.`),
      (m) => B(`${m.apellido} y ${m.amigo} se cruzaron ${en(m)} y fue ${r(m)}. Volvieron en el mismo taxi.`, `${m.apellido} y ${m.amigo} se cruzaron y fue ${r(m)}. Volvieron en el mismo taxi.`),
    ) },
  // Hitos: pasan una vez en la carrera
  { id: 'hito-puntos', peso: 9, si: (m) => hito(m, 'puntos') && !copa(m), t: (m) => T(`${m.apellido} ya aparece en la lista del mundo`, 'Ya aparece en la lista del mundo'), baja: (m) => B(`Sumó sus primeros puntos. Es ${mil(m.puesto)} del mundo: hay que bajar harto con el dedo, pero está.`) },
  { id: 'hito-grande', peso: 10, si: (m) => hito(m, 'grande') && !!m.ultimo && de(m).cat === 'slam', t: (m) => T(`${m.apellido} ya jugó su primer Grand Slam`, 'El primer Grand Slam no se olvida'), baja: (m) => B(`Llegó hasta ${de(m).ronda} ${del(m)}. Se trajo una toalla y dice que se la regalaron.`) },
  { id: 'hito-quinientos', peso: 6, si: (m) => hito(m, 'quinientos'), t: (m) => T(`${m.apellido} se mete entre los 500 primeros`, 'Ya está entre los 500 primeros'), baja: (m) => B(`Es ${m.puesto} del mundo. Todavía paga sus pasajes, pero ya le escriben bien el nombre en los cuadros.`) },
  { id: 'hito-doscientos', peso: 8, si: (m) => hito(m, 'doscientos'), t: (m) => T(`${m.apellido} golpea la puerta: ya es ${m.puesto}`, `Golpea la puerta: ya es ${m.puesto}`), baja: () => 'Entre los 200 primeros ya no hay partidos fáciles. Los otros dicen lo mismo de él.' },
  { id: 'hito-cien', peso: 10, si: (m) => hito(m, 'cien'), t: (m) => T(`${m.apellido}, entre los cien mejores del mundo`, 'Entre los cien mejores del mundo'), baja: (m) => B(`Amaneció ${m.puesto} del ranking. ${cero(m) ? 'Su mamá imprimió la lista y la pegó en el refrigerador.' : 'El teléfono no ha parado de sonar.'}`) },
  { id: 'hito-cincuenta', peso: 9, si: (m) => hito(m, 'cincuenta'), t: (m) => T(`${m.apellido} ya está entre los 50 primeros`, 'Ya está entre los 50 primeros'), baja: (m) => B(`Es ${m.puesto} del mundo. Desde aquí se alcanza a ver la punta, y también cuánto falta.`) },
  { id: 'hito-diez', peso: 10, si: (m) => hito(m, 'diez') && m.puesto > 1, t: (m) => T(`Top 10: ${m.apellido} se sienta en la mesa grande`, 'Top 10: ya se sienta en la mesa grande'), baja: (m) => B(`Es ${m.puesto} del mundo. ${m.puesto > 2 ? `Quedan ${m.puesto - 1} por delante, y` : 'Queda uno por delante, y'} ya saben cómo se llama.`) },
  { id: 'hito-uno', peso: 10, si: (m) => hito(m, 'uno') && m.puesto === 1, t: (m) => T(`${m.apellido} es el número uno del mundo`, 'Hay un nuevo número uno del mundo'), baja: () => 'No queda nadie por encima. En su club de siempre abrieron la cancha gratis hasta medianoche.' },
  { id: 'hito-vuelta', peso: 8, si: (m) => hito(m, 'vuelta') && cae(m),
    t: V(
      (m) => T(`${m.apellido} volvió, y eso ya es noticia`, 'Volvió, y eso ya es noticia'),
      (m) => T(`${m.apellido} está de vuelta, y entero`, 'Está de vuelta, y entero'),
      (m) => T(`Se echaba de menos a ${m.apellido}`, 'Se le echaba de menos'),
    ),
    baja: V(
      (m) => B(`Reapareció ${en(m)} después de la lesión y llegó hasta ${de(m).ronda}. Lo que más le dolió fue perder.`, `Reapareció después de la lesión y llegó hasta ${de(m).ronda}.`),
      (m) => B(`Volvió ${en(m)} y llegó hasta ${de(m).ronda}. El hielo, esta vez, fue para la bebida.`, `Volvió y llegó hasta ${de(m).ronda}. El hielo, esta vez, fue para la bebida.`),
      (m) => B(`Volvió a competir ${en(m)} después de semanas parado. Perdió en ${de(m).ronda} y sonrió más que el que ganó.`, `Volvió después de semanas parado. Perdió en ${de(m).ronda} y sonrió más que el que ganó.`),
    ) },
];

const CIFRAS: [tope: number, marca: string][] = [[500, 'quinientos'], [200, 'doscientos'], [100, 'cien'], [50, 'cincuenta'], [10, 'diez'], [1, 'uno']], VIEJO = -99;
/** Anota lo que se cuenta despues: lo que pasa una sola vez en la carrera (hito-cien, hito-grande), a quien dejaste afuera esta semana y la vuelta de una lesion. Tambien giro, con que redaccion parte esta carrera, y leyenda, si es un campeon retirado que vuelve a tener 18. Se llama despues de cada partido y al abrir cada semana. En una carrera guardada de antes, lo que ya habia pasado queda anotado como viejo y no se anuncia. */
export function hitos(e: Temporada) {
  const c = e.c, v = c?.vida; if (!c || !v) return; const M = v.marcas, H = v.hechos, yo = mio(e), u = v.ultimo, ahora = !!u && u.va === v.va, cero = !REAL[e.yo], enSlam = ahora && u!.cat === 'slam';
  M.giro ??= -(e.suerte % 997); if (RETIRADOS.includes(e.yo)) M.leyenda ??= 0;
  if (!H.mirado) { H.mirado = 1; if (cero) M['de-cero'] = 0; for (const [n, k] of CIFRAS) if (e.mejor <= n) M[`hito-${k}`] = VIEJO; if (yo.puntos > 0 || !cero) M['hito-puntos'] ??= VIEJO; if (!cero || SLAMS.some((s) => e.antes[s]?.[e.yo] !== undefined || (!enSlam && e.ahora[s]?.[e.yo] !== undefined))) M['hito-grande'] ??= VIEJO; }
  const pon = (k: string) => { M[`hito-${k}`] ??= v.va; }; for (const [n, k] of CIFRAS) if (yo.puesto <= n && yo.puntos > 0) pon(k); if (yo.puntos > 0) pon('puntos'); if (enSlam) pon('grande');
  if (ahora && u!.gane) { if (u!.sorpresa > 0.45) M['hito-sorpresa'] = v.va; if (u!.puesto < 11 && v.puesto > 30) M['hito-bota'] = v.va; if (u!.puesto === 1) M['hito-rey'] = v.va; }
  if (c.lesion) { M['lesion-desde'] ??= v.va; M['lesion-hasta'] = v.va; } else if (ahora && M['lesion-hasta'] !== undefined) { if (v.va - M['lesion-desde'] > 3) M['hito-vuelta'] = v.va; delete M['lesion-desde']; delete M['lesion-hasta']; }
  if (v.racha > 0) H.corrida = v.racha; else { if (ahora && v.racha === -1 && (H.corrida ?? 0) > 7) M['hito-corte'] = v.va; H.corrida = 0; }
}

const GUARDA = 7, TOPE = 80;
/** La portada de esta semana, si hubo algo que contar. m es mundo(e). No repite un titular dentro del mismo ano, casi nunca sale dos semanas seguidas, y lo que vale la pena queda en el album v.diario. Se llama una vez, al terminar el torneo. */
export function publicar(e: Temporada, m: Mundo): (Recorte & { id: string }) | undefined {
  const v = e.c?.vida; if (!v) return undefined; const l = TITULARES.filter((t) => { const ya = v.vistas[`tt-${t.id}`]; if (ya !== undefined && v.va - ya < 45) return false; try { return t.si(m); } catch { return false; } }); if (!l.length) return undefined;
  const llama = Math.max(...l.map((t) => t.peso)), k = `${e.suerte}|${v.va}|diario`, seguida = v.vistas.tt !== undefined && v.va - v.vistas.tt < 2; if (suerteDe(`${k}|sale`) > (llama > 7 ? 1 : llama > 6 ? (seguida ? 0.5 : 0.9) : llama > 4 ? (seguida ? 0.15 : 0.5) : seguida ? 0 : 0.25)) return undefined;
  let s = l.reduce((n, t) => n + t.peso ** 3, 0) * suerteDe(`${k}|cual`); const t = l.find((x) => (s -= x.peso ** 3) <= 0) ?? l.at(-1)!, x: Recorte = { ano: e.ano, sem: m.sem, t: t.t(m), baja: t.baja(m) };
  v.vistas[`tt-${t.id}`] = v.vistas.tt = v.va; if (t.peso >= GUARDA) { v.diario.push(x); if (v.diario.length > TOPE) v.diario.splice(1, 1); } return { ...x, id: t.id };
}
