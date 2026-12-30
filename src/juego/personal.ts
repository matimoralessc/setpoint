export type Rol = 'entrenador' | 'preparador' | 'kine' | 'mental' | 'encordador';
export const ROLES: Rol[] = ['entrenador', 'preparador', 'kine', 'mental', 'encordador'];
export interface Puesto { nombre: string; hace: string; sueldo: number[]; gente: string[]; viaja?: true }
export const ROL: Record<Rol, Puesto> = {
  entrenador: { nombre: 'Entrenador', hace: 'Más puntos por jugar y entrenar, y sube tu techo en los golpes', sueldo: [600, 1400, 3000, 6500, 12000], gente: ['Rolo Cárcamo', 'Mauricio Albarrán', 'Giulia Ferrante', 'Henrik Solberg', 'Amélie Desrosiers'], viaja: true },
  preparador: { nombre: 'Preparador físico', hace: 'Te cansas menos en los partidos y los años pesan menos', sueldo: [400, 900, 1500, 3000, 5500], gente: ['Tito Lagos', 'Carla Montoya', 'Bruno Keller', 'Ingrid Haugen', 'Marcus Adeyemi'], viaja: true },
  kine: { nombre: 'Kinesiólogo', hace: 'Recuperas más energía y te lesionas menos', sueldo: [400, 900, 1600, 3200, 6000], gente: ['Paula Infante', 'Joaquín Barrera', 'Sofie Lindqvist', 'Tomasz Wrona', 'Naomi Fujisaki'], viaja: true },
  mental: { nombre: 'Psicólogo', hace: 'Sube tu mente en los puntos importantes', sueldo: [200, 450, 900, 1800, 3500], gente: ['Andrea Pizarro', 'Fabián Echave', 'Lucía Marchetti', 'Oliver Bramwell', 'Dra. Katrin Vogel'] },
  encordador: { nombre: 'Encordador', hace: 'Raqueta más precisa y cuerdas a precio de costo', sueldo: [150, 350, 700, 1500, 3000], gente: ['Don Checho', 'Nicole Araya', 'Piotr Malik', 'Haruto Senda', 'Jean-Luc Barbier'] },
};
export const PIDE = [0, 0, 0, 300, 100, 30], COMISION = [0, 0, 0.05, 0.08, 0.1, 0.1];
export type Equipo = Partial<Record<Rol, number>>;
export const sueldos = (q: Equipo) => ROLES.reduce((s, r) => s + (q[r] ? ROL[r].sueldo[q[r]! - 1] : 0), 0);
export const viajan = (q: Equipo) => ROLES.filter((r) => q[r] && ROL[r].viaja).length;
export const PARTIDA = (puesto: number): Equipo => (puesto <= 10 ? { entrenador: 4, preparador: 4, kine: 4, mental: 3, encordador: 3 } : puesto <= 30 ? { entrenador: 3, preparador: 3, kine: 3, mental: 2, encordador: 2 } : puesto <= 100 ? { entrenador: 3, preparador: 2, kine: 2, encordador: 1 } : puesto <= 300 ? { entrenador: 1 } : {});
