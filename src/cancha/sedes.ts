// Colores y nombre pintado de cada cancha dura. Mirados en fotos de cada estadio (diciembre de 2026) y aproximados a ojo.
// `letra` va en el suelo, detras de las dos lineas de fondo. El dibujo de las letras es propio.
export interface Sede { dentro: string; fuera: string; muro: string; acento: string; letra?: string }
const s = (dentro: string, fuera: string, muro: string, acento: string, letra?: string): Sede => ({ dentro, fuera, muro, acento, letra });
export const COMUN: Record<string, Sede> = {
  dura: s('#1c5398', '#28694a', '#2f6e55', '#2f7fe0'), arcilla: s('#a5502a', '#a5502a', '#2f6e55', '#d9652f'), pasto: s('#3f7a2c', '#3f7a2c', '#2f6e55', '#3f9a4a'),
};
export const SEDES: Record<string, Sede> = {
  australia: s('#1673bd', '#2389d2', '#174a94', '#25a0f0', 'MELBOURNE'),
  brisbane: s('#1b64a8', '#2f86c2', '#1c4f8c', '#3aa0e0', 'BRISBANE'),
  roterdam: s('#1f7d66', '#4d5a5e', '#1f5a50', '#2fb08f', 'ROTTERDAM'),
  indianwells: s('#51438f', '#2c7350', '#27533f', '#8a6fe0', 'INDIAN WELLS'),
  miami: s('#1b5f9c', '#148a92', '#15686f', '#1fc0c8', 'MIAMI'),
  washington: s('#26549c', '#37745a', '#23456f', '#e0544a', 'WASHINGTON'),
  canada: s('#2f559f', '#357a50', '#2a4a80', '#e0484a', 'TORONTO'),
  cincinnati: s('#125a9e', '#2580c0', '#174a80', '#2f9bea', 'CINCINNATI'),
  usopen: s('#27559c', '#3f8246', '#1f427f', '#3f7fe8', 'NEW YORK'),
  tokio: s('#2560b0', '#2288c4', '#1c4a86', '#38a8e8', 'TOKYO'),
  shanghai: s('#4c4494', '#2f8050', '#2c4f6c', '#8f74e8', 'SHANGHAI'),
  viena: s('#2078b8', '#34588c', '#22406c', '#3f9ae8', 'VIENNA'),
  paris: s('#2f9c7c', '#5f686a', '#1f4c42', '#37c79c', 'PARIS'),
  finales: s('#6f86bc', '#1c4fae', '#173a80', '#4a8cff', 'TURIN'),
};
export const sede = (sup: string, id?: string): Sede => (sup === 'dura' && id && SEDES[id]) || COMUN[sup];
