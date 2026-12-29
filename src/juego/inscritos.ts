// Los jugadores de un Grand Slam de 128, ademas de los de siempre. Solo datos: ni pantalla ni `three`.
// Puestos: lista oficial de inscritos del Abierto de Australia 2027 (Tennis Australia, 21 de diciembre de 2026; ranking del 23 de noviembre).
// Mano, reves, altura, saque, resto y resultados por superficie: TML-Database, partidos ATP de 2024 a enero de 2026.
// Con pocos partidos en esa base el dato se acerca al promedio. Merida y Samuel no estan: mano, reves y altura son supuestos.
// Aspecto: `rasgos.ts`. Armas: criterio mio. Las notas salen del puesto y de esos datos.
import type { Atributos } from './atributos';
/** armas: D derecha, R reves, S saque, V volea, C slice, T toque, P piernas. */
export type Fila = [id: string, nombre: string, pais: string, zurdo: 0 | 1, reves: 1 | 2, cm: number, nivel: number, ace: number, doble: number, primero: number, gana1: number, gana2: number, resto: number, arcilla: number, dura: number, pasto: number, armas: string, corto?: string];
export const FILAS: Fila[] = [
  ['fils', 'Arthur Fils', 'FRA', 0, 2, 185, 6, 0.076, 0.04, 0.615, 0.74, 0.508, 0.371, -2, 1, 4, 'D'],
  ['cobolli', 'Flavio Cobolli', 'ITA', 0, 2, 183, 7, 0.064, 0.038, 0.557, 0.712, 0.523, 0.365, 7, -4, 0, 'DP'],
  ['tiafoe', 'Frances Tiafoe', 'USA', 0, 2, 188, 8, 0.095, 0.03, 0.579, 0.742, 0.528, 0.357, 2, 0, -5, 'VT'],
  ['jodar', 'Rafael Jódar', 'ESP', 0, 2, 191, 10, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 0, 3, 0, 'D'],
  ['paul', 'Tommy Paul', 'USA', 0, 2, 185, 13, 0.069, 0.024, 0.613, 0.72, 0.545, 0.402, 5, -2, 4, 'PV'],
  ['lehecka', 'Jiri Lehecka', 'CZE', 0, 2, 185, 14, 0.109, 0.032, 0.623, 0.759, 0.523, 0.354, -1, 0, 4, 'DR'],
  ['mensik', 'Jakub Mensik', 'CZE', 0, 2, 196, 15, 0.143, 0.046, 0.602, 0.761, 0.48, 0.363, 1, 3, -7, 'SR'],
  ['davidovich', 'Alejandro Davidovich Fokina', 'ESP', 0, 2, 180, 16, 0.05, 0.028, 0.664, 0.682, 0.521, 0.381, -3, 1, 3, 'PT'],
  ['auger', 'Félix Auger-Aliassime', 'CAN', 0, 2, 193, 17, 0.124, 0.045, 0.653, 0.762, 0.512, 0.367, 0, 3, -7, 'SD'],
  ['nakashima', 'Brandon Nakashima', 'USA', 0, 2, 188, 19, 0.113, 0.014, 0.662, 0.744, 0.538, 0.345, -5, 0, 7, 'R'],
  ['fcerundolo', 'Francisco Cerúndolo', 'ARG', 0, 2, 185, 20, 0.045, 0.037, 0.629, 0.681, 0.518, 0.394, 7, -2, -19, 'D', 'F. Cerúndolo'],
  ['darderi', 'Luciano Darderi', 'ITA', 0, 2, 183, 21, 0.076, 0.035, 0.594, 0.71, 0.514, 0.365, 17, -21, -7, 'D'],
  ['tien', 'Learner Tien', 'USA', 1, 2, 180, 22, 0.052, 0.047, 0.619, 0.684, 0.516, 0.368, -18, 6, -1, 'RP'],
  ['rublev', 'Andrey Rublev', 'RUS', 0, 2, 188, 23, 0.102, 0.034, 0.613, 0.765, 0.527, 0.371, 3, 0, -4, 'D'],
  ['khachanov', 'Karen Khachanov', 'RUS', 0, 2, 198, 24, 0.089, 0.025, 0.638, 0.742, 0.522, 0.37, 3, -1, 1, 'R'],
  ['bublik', 'Alexander Bublik', 'KAZ', 0, 2, 196, 25, 0.147, 0.072, 0.615, 0.774, 0.459, 0.349, 6, -4, 4, 'ST'],
  ['vacherot', 'Valentin Vacherot', 'MON', 0, 2, 193, 26, 0.085, 0.034, 0.656, 0.71, 0.528, 0.358, -7, 9, 0, 'S'],
  ['blockx', 'Alexander Blockx', 'BEL', 0, 2, 193, 28, 0.072, 0.03, 0.64, 0.695, 0.494, 0.344, 0, 0, -4, 'D'],
  ['etcheverry', 'Tomás Martín Etcheverry', 'ARG', 0, 2, 196, 29, 0.086, 0.02, 0.645, 0.72, 0.501, 0.364, 2, 1, -9, 'R', 'Etcheverry'],
  ['hurkacz', 'Hubert Hurkacz', 'POL', 0, 2, 196, 30, 0.155, 0.019, 0.64, 0.781, 0.538, 0.343, 7, -3, 1, 'SV'],
  ['fery', 'Arthur Fery', 'GBR', 0, 2, 175, 32, 0.063, 0.031, 0.612, 0.671, 0.526, 0.359, 0, 1, -3, 'VP'],
  ['buse', 'Ignacio Buse', 'PER', 0, 2, 183, 33, 0.054, 0.033, 0.609, 0.716, 0.488, 0.363, 10, -11, 0, 'D'],
  ['vanassche', 'Luca Van Assche', 'FRA', 0, 2, 178, 34, 0.058, 0.041, 0.623, 0.694, 0.506, 0.355, -6, 1, -3, 'P'],
  ['michelsen', 'Alex Michelsen', 'USA', 0, 2, 193, 35, 0.061, 0.032, 0.669, 0.696, 0.504, 0.37, -12, 3, 1, 'R'],
  ['arnaldi', 'Matteo Arnaldi', 'ITA', 0, 2, 185, 37, 0.08, 0.038, 0.567, 0.716, 0.505, 0.365, 3, 0, -10, 'P'],
  ['humbert', 'Ugo Humbert', 'FRA', 1, 2, 188, 38, 0.089, 0.027, 0.628, 0.74, 0.546, 0.363, -14, 6, -4, 'R'],
  ['struff', 'Jan-Lennard Struff', 'GER', 0, 2, 193, 39, 0.112, 0.045, 0.587, 0.761, 0.504, 0.359, 7, -8, 7, 'SV'],
  ['zandschulp', 'Botic van de Zandschulp', 'NED', 0, 2, 191, 40, 0.066, 0.053, 0.619, 0.71, 0.456, 0.365, 2, -2, -1, 'V'],
  ['borges', 'Nuno Borges', 'POR', 0, 2, 185, 41, 0.069, 0.029, 0.654, 0.71, 0.499, 0.365, 3, -1, -5, 'R'],
  ['merida', 'Daniel Mérida', 'ESP', 0, 2, 185, 42, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 0, 0, 0, 'D'],
  ['berrettini', 'Matteo Berrettini', 'ITA', 0, 2, 196, 43, 0.132, 0.019, 0.683, 0.773, 0.527, 0.343, 13, -5, -2, 'SDC'],
  ['bergs', 'Zizou Bergs', 'BEL', 0, 2, 185, 44, 0.085, 0.046, 0.599, 0.725, 0.517, 0.365, -12, 5, -4, 'DV'],
  ['halys', 'Quentin Halys', 'FRA', 0, 2, 191, 45, 0.144, 0.05, 0.588, 0.781, 0.495, 0.316, 9, -5, 1, 'S'],
  ['tirante', 'Thiago Agustín Tirante', 'ARG', 0, 2, 185, 47, 0.063, 0.03, 0.646, 0.711, 0.492, 0.349, 2, -6, 0, 'D', 'Tirante'],
  ['gea', 'Arthur Géa', 'FRA', 0, 2, 180, 48, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 0, -4, 0, 'P'],
  ['navone', 'Mariano Navone', 'ARG', 0, 2, 178, 49, 0.032, 0.03, 0.653, 0.64, 0.499, 0.405, 10, -12, -8, 'P'],
  ['griekspoor', 'Tallon Griekspoor', 'NED', 0, 2, 188, 50, 0.105, 0.039, 0.647, 0.747, 0.518, 0.32, 3, -3, 8, 'C'],
  ['shapovalov', 'Denis Shapovalov', 'CAN', 1, 1, 185, 51, 0.101, 0.078, 0.594, 0.745, 0.499, 0.37, -9, 4, -4, 'RS'],
  ['norrie', 'Cameron Norrie', 'GBR', 1, 2, 188, 52, 0.061, 0.027, 0.66, 0.71, 0.524, 0.36, 2, 0, -2, 'PR'],
  ['baez', 'Sebastián Báez', 'ARG', 0, 2, 170, 53, 0.026, 0.024, 0.724, 0.632, 0.512, 0.399, 11, -10, -15, 'P'],
  ['jcerundolo', 'Juan Manuel Cerúndolo', 'ARG', 1, 2, 183, 54, 0.051, 0.039, 0.609, 0.674, 0.511, 0.377, 4, -11, 0, 'P', 'J. M. Cerúndolo'],
  ['collignon', 'Raphaël Collignon', 'BEL', 0, 2, 191, 55, 0.082, 0.079, 0.65, 0.728, 0.433, 0.345, -8, 4, -4, 'D'],
  ['faria', 'Jaime Faria', 'POR', 0, 2, 188, 56, 0.086, 0.055, 0.599, 0.724, 0.458, 0.343, -7, 2, -3, 'S'],
  ['rinderknech', 'Arthur Rinderknech', 'FRA', 0, 2, 196, 57, 0.125, 0.036, 0.636, 0.759, 0.498, 0.326, -3, 0, 3, 'S'],
  ['hijikata', 'Rinky Hijikata', 'AUS', 0, 2, 178, 58, 0.051, 0.035, 0.6, 0.672, 0.489, 0.351, -15, 5, -3, 'P'],
  ['machac', 'Tomas Machac', 'CZE', 0, 2, 183, 59, 0.072, 0.036, 0.633, 0.707, 0.527, 0.369, -5, 3, -3, 'RP'],
  ['mannarino', 'Adrian Mannarino', 'FRA', 1, 2, 180, 60, 0.061, 0.027, 0.599, 0.692, 0.514, 0.349, -8, 1, -1, 'T'],
  ['vallejo', 'Adolfo Daniel Vallejo', 'PAR', 0, 2, 183, 61, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 3, 0, 0, 'D', 'Vallejo'],
  ['bellucci', 'Mattia Bellucci', 'ITA', 1, 2, 175, 62, 0.097, 0.041, 0.604, 0.721, 0.507, 0.345, -6, 1, 0, 'VT'],
  ['marozsan', 'Fabian Marozsan', 'HUN', 0, 2, 193, 63, 0.061, 0.03, 0.646, 0.701, 0.511, 0.359, -1, 2, -9, 'T'],
  ['kecmanovic', 'Miomir Kecmanovic', 'SRB', 0, 2, 183, 64, 0.059, 0.028, 0.619, 0.716, 0.513, 0.363, -5, 1, 0, 'P'],
  ['ugocarabelli', 'Camilo Ugo Carabelli', 'ARG', 0, 2, 185, 65, 0.044, 0.037, 0.611, 0.672, 0.456, 0.369, 6, -5, -9, 'D'],
  ['diazacosta', 'Facundo Díaz Acosta', 'ARG', 1, 2, 183, 66, 0.039, 0.043, 0.64, 0.673, 0.511, 0.382, 8, -11, -4, 'D'],
  ['hanfmann', 'Yannick Hanfmann', 'GER', 0, 2, 193, 67, 0.076, 0.023, 0.675, 0.693, 0.52, 0.355, -3, 7, -12, 'S'],
  ['quinn', 'Ethan Quinn', 'USA', 0, 2, 191, 68, 0.081, 0.04, 0.634, 0.694, 0.493, 0.351, 5, -7, 4, 'D'],
  ['kopriva', 'Vit Kopriva', 'CZE', 0, 2, 178, 69, 0.053, 0.052, 0.606, 0.67, 0.453, 0.361, 4, -6, -6, 'P'],
  ['munar', 'Jaume Munar', 'ESP', 0, 2, 183, 70, 0.054, 0.041, 0.643, 0.705, 0.494, 0.393, -2, 2, -1, 'P'],
  ['landaluce', 'Martín Landaluce', 'ESP', 0, 2, 193, 71, 0.07, 0.054, 0.616, 0.709, 0.458, 0.336, -8, -3, 0, 'S'],
  ['altmaier', 'Daniel Altmaier', 'GER', 0, 1, 188, 72, 0.086, 0.03, 0.613, 0.714, 0.476, 0.344, -4, 2, -3, 'R'],
  ['molcan', 'Alex Molcan', 'SVK', 1, 2, 178, 73, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, -1, 4, 0, 'P'],
  ['safiullin', 'Roman Safiullin', 'RUS', 0, 2, 185, 74, 0.087, 0.039, 0.618, 0.725, 0.508, 0.359, -9, 3, -3, 'D'],
  ['atmane', 'Terence Atmane', 'FRA', 1, 2, 193, 75, 0.103, 0.051, 0.584, 0.738, 0.457, 0.351, -1, -3, 0, 'S'],
  ['carreno', 'Pablo Carreño Busta', 'ESP', 0, 2, 188, 76, 0.049, 0.03, 0.641, 0.696, 0.498, 0.354, -6, 3, -4, 'R'],
  ['svajda', 'Zachary Svajda', 'USA', 0, 2, 175, 77, 0.063, 0.031, 0.643, 0.672, 0.497, 0.363, 0, -2, -3, 'P'],
  ['medjedovic', 'Hamad Medjedovic', 'SRB', 0, 2, 188, 78, 0.112, 0.039, 0.652, 0.737, 0.515, 0.347, -4, 3, 0, 'D'],
  ['burruchaga', 'Román Andrés Burruchaga', 'ARG', 0, 2, 183, 79, 0.038, 0.032, 0.636, 0.663, 0.468, 0.386, -3, 0, 0, 'P', 'Burruchaga'],
  ['droguet', 'Titouan Droguet', 'FRA', 0, 2, 191, 80, 0.08, 0.031, 0.621, 0.698, 0.486, 0.363, 1, -4, 0, 'D'],
  ['majchrzak', 'Kamil Majchrzak', 'POL', 0, 2, 183, 81, 0.078, 0.021, 0.632, 0.728, 0.517, 0.37, -4, 1, 6, 'P'],
  ['samuel', 'Toby Samuel', 'GBR', 0, 2, 188, 82, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 0, 0, 0, 'D'],
  ['duckworth', 'James Duckworth', 'AUS', 0, 2, 183, 83, 0.091, 0.034, 0.59, 0.732, 0.531, 0.318, -4, -1, 1, 'V'],
  ['basilashvili', 'Nikoloz Basilashvili', 'GEO', 0, 2, 185, 84, 0.086, 0.048, 0.547, 0.757, 0.491, 0.358, -5, 1, 1, 'DR'],
  ['kovacevic', 'Aleksandar Kovacevic', 'USA', 0, 1, 183, 85, 0.113, 0.044, 0.589, 0.759, 0.496, 0.32, -8, 2, -1, 'RS'],
  ['wong', 'Coleman Wong', 'HKG', 0, 2, 191, 86, 0.131, 0.025, 0.625, 0.739, 0.478, 0.346, -5, 4, -5, 'S'],
  ['jacquet', 'Kyrian Jacquet', 'FRA', 0, 2, 175, 87, 0.077, 0.035, 0.607, 0.705, 0.485, 0.359, -4, 1, 0, 'D'],
  ['seyboth', 'Thiago Seyboth Wild', 'BRA', 0, 2, 185, 88, 0.068, 0.036, 0.631, 0.695, 0.489, 0.342, 4, -6, 2, 'D'],
  ['prizmic', 'Dino Prizmic', 'CRO', 0, 2, 188, 89, 0.064, 0.036, 0.623, 0.693, 0.479, 0.362, 2, -5, 0, 'P'],
  ['fearnley', 'Jacob Fearnley', 'GBR', 0, 2, 183, 90, 0.07, 0.077, 0.608, 0.712, 0.471, 0.359, 8, -7, -2, 'V'],
  ['dzumhur', 'Damir Dzumhur', 'BIH', 0, 2, 175, 91, 0.016, 0.031, 0.666, 0.624, 0.527, 0.386, 8, -6, -10, 'TP'],
  ['trungelliti', 'Marco Trungelliti', 'ARG', 0, 2, 178, 92, 0.057, 0.037, 0.61, 0.689, 0.486, 0.341, 1, -4, 0, 'C'],
  ['bonzi', 'Benjamin Bonzi', 'FRA', 0, 2, 183, 93, 0.065, 0.024, 0.65, 0.702, 0.524, 0.351, -1, 2, -8, 'V'],
  ['bu', 'Bu Yunchaokete', 'CHN', 0, 2, 185, 94, 0.088, 0.023, 0.573, 0.737, 0.508, 0.348, -17, 5, -7, 'D', 'Bu'],
  ['brooksby', 'Jenson Brooksby', 'USA', 0, 2, 193, 95, 0.039, 0.029, 0.626, 0.68, 0.512, 0.388, 12, -6, 3, 'RC'],
  ['giron', 'Marcos Giron', 'USA', 0, 2, 180, 96, 0.064, 0.02, 0.611, 0.714, 0.513, 0.363, -11, 1, 8, 'P'],
  ['virtanen', 'Otto Virtanen', 'FIN', 0, 2, 193, 97, 0.102, 0.051, 0.581, 0.718, 0.497, 0.348, -2, -4, 3, 'S'],
  ['piros', 'Zsombor Piros', 'HUN', 0, 2, 180, 98, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 6, 1, 0, 'P'],
  ['walton', 'Adam Walton', 'AUS', 0, 2, 183, 99, 0.079, 0.028, 0.626, 0.72, 0.509, 0.338, 1, -3, -1, 'S'],
  ['zheng', 'Michael Zheng', 'USA', 0, 2, 188, 100, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 0, 0, 0, 'P'],
  ['cilic', 'Marin Cilic', 'CRO', 0, 2, 198, 70, 0.119, 0.041, 0.573, 0.756, 0.498, 0.325, -14, 0, 10, 'SD'],
  ['rune', 'Holger Rune', 'DEN', 0, 2, 188, 14, 0.075, 0.035, 0.611, 0.732, 0.54, 0.361, 0, 2, -4, 'RV'],
  ['korda', 'Sebastian Korda', 'USA', 0, 2, 196, 45, 0.109, 0.027, 0.602, 0.743, 0.529, 0.364, -5, 1, 6, 'RV'],
  ['cazaux', 'Arthur Cazaux', 'FRA', 0, 2, 183, 74, 0.109, 0.031, 0.59, 0.758, 0.492, 0.339, 4, -1, -3, 'D'],
  ['kokkinakis', 'Thanasi Kokkinakis', 'AUS', 0, 2, 193, 84, 0.125, 0.033, 0.63, 0.749, 0.509, 0.331, -6, 2, 0, 'SD'],
  ['dimitrov', 'Grigor Dimitrov', 'BUL', 0, 1, 191, 35, 0.108, 0.047, 0.605, 0.79, 0.524, 0.371, -3, 3, 2, 'CTV'],
  ['draper', 'Jack Draper', 'GBR', 1, 2, 193, 15, 0.107, 0.038, 0.61, 0.77, 0.523, 0.383, -5, 3, 5, 'SD'],
  ['popyrin', 'Alexei Popyrin', 'AUS', 0, 2, 196, 60, 0.114, 0.037, 0.634, 0.747, 0.494, 0.343, 1, 1, -4, 'SD'],
  ['shevchenko', 'Alexander Shevchenko', 'KAZ', 0, 2, 188, 109, 0.068, 0.035, 0.61, 0.684, 0.477, 0.361, -1, 1, -6, 'D'],
  ['damm', 'Martin Damm', 'USA', 1, 2, 203, 110, 0.116, 0.036, 0.627, 0.723, 0.512, 0.337, 0, 2, 0, 'SV'],
  ['harris', 'Lloyd Harris', 'RSA', 0, 2, 193, 111, 0.126, 0.029, 0.658, 0.736, 0.48, 0.322, -4, -2, 2, 'S'],
  ['moutet', 'Corentin Moutet', 'FRA', 1, 2, 180, 112, 0.035, 0.028, 0.641, 0.671, 0.511, 0.388, 2, -3, 6, 'TC'],
  ['sonego', 'Lorenzo Sonego', 'ITA', 0, 2, 191, 113, 0.077, 0.026, 0.668, 0.734, 0.515, 0.331, -7, 1, 5, 'VS'],
  ['mpetshi', 'Giovanni Mpetshi Perricard', 'FRA', 0, 1, 203, 114, 0.189, 0.053, 0.663, 0.786, 0.534, 0.268, 0, 1, -2, 'SV'],
  ['wu', 'Wu Yibing', 'CHN', 0, 2, 183, 115, 0.055, 0.026, 0.637, 0.693, 0.506, 0.343, -4, 1, 0, 'D', 'Wu'],
  ['shimabukuro', 'Sho Shimabukuro', 'JPN', 0, 2, 180, 116, 0.075, 0.035, 0.62, 0.7, 0.49, 0.355, 0, 0, 0, 'P'],
  ['basavareddy', 'Nishesh Basavareddy', 'USA', 0, 2, 180, 117, 0.063, 0.044, 0.591, 0.698, 0.501, 0.339, -4, 2, -9, 'P'],
];
/** Los cien mejores del ranking, en orden. */
export const CIEN = 'zverev sinner alcaraz shelton medvedev fils cobolli tiafoe fritz jodar deminaur djokovic paul lehecka mensik davidovich auger ruud nakashima fcerundolo darderi tien rublev khachanov bublik vacherot musetti blockx etcheverry hurkacz tabilo fery buse vanassche michelsen tsitsipas arnaldi humbert struff zandschulp borges merida berrettini bergs halys fonseca tirante gea navone griekspoor shapovalov norrie baez jcerundolo collignon faria rinderknech hijikata machac mannarino vallejo bellucci marozsan kecmanovic ugocarabelli diazacosta hanfmann quinn kopriva munar landaluce altmaier molcan safiullin atmane carreno svajda medjedovic burruchaga droguet majchrzak samuel duckworth basilashvili kovacevic wong jacquet seyboth prizmic fearnley dzumhur trungelliti bonzi bu brooksby giron virtanen piros walton zheng'.split(' ');
/** Entran por ranking protegido. */
export const PROTEGIDOS = ['rune', 'korda', 'cazaux', 'kokkinakis'];
/** Los de la qualy. En el torneo de verdad se definen en enero: estos son los que siguen en el ranking y tres del juego. */
export const QUALY = 'cilic dimitrov draper popyrin shevchenko damm harris moutet sonego mpetshi wu shimabukuro basavareddy kyrgios jarry garin'.split(' ');
/** Invitados: los retirados del juego. */
export const RETIRADOS = ['federer', 'nadal', 'murray', 'rios', 'delpotro', 'gonzalez', 'thiem', 'wawrinka'];

const lim = (x: number) => Math.round(Math.min(96, Math.max(48, x)));
/** Notas de 0 a 100: parten del puesto en el ranking y las mueven sus numeros de saque y resto, su altura y sus armas. */
export function notas(f: Fila): Atributos {
  const [, , , , , cm, niv, , , p, g1, g2, r, , , , ar] = f, b = 88 - 3.7 * Math.log(Math.max(3, niv)), t = (k: string) => (ar.includes(k) ? 8 : 0), v = (k: number) => ((niv * k) % 7) - 3;
  return { derecha: lim(b + t('D') + v(2)), reves: lim(b - 2 + t('R') + v(3)), saque: lim(b + 230 * (p * g1 + (1 - p) * g2 - 0.63) + t('S') / 2), resto: lim(b + 230 * (r - 0.358)), volea: lim(b - 6 + t('V') * 1.5 + v(5)), slice: lim(b - 7 + t('C') * 1.5 + v(4)), toque: lim(b - 7 + t('T') * 2 + v(6)), piernas: lim(b + 2 + t('P') - (cm - 185) * 0.35), fondo: lim(b + 2 + t('P') / 2 + v(3)), mente: lim(b + v(5)) };
}
