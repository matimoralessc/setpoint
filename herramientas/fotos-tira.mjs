// Corta la foto de las 25 caras en las miniaturas de la pantalla de elegir. Uso: node herramientas/fotos-tira.mjs foto.png
// La foto: ver.html?retrato=(todos los id, en el orden de jugadores.ts)&v=25&col=5&an=1600&al=1600&fondo=8fa3b0
import fs from 'node:fs'; import sharp from 'sharp';
const ids = [...fs.readFileSync('src/juego/jugadores.ts', 'utf8').matchAll(/^ {2}j\(\['([a-z]+)'/gm)].map((m) => m[1]), D = 'src/ui/caras'; fs.mkdirSync(D, { recursive: true });
const { width } = await sharp(process.argv[2]).metadata(), c = Math.round(width / 5);
await Promise.all(ids.map((id, i) => sharp(process.argv[2]).extract({ left: (i % 5) * c, top: Math.floor(i / 5) * c, width: c, height: c }).resize(150, 150).webp({ quality: 80 }).toFile(`${D}/${id}.webp`)));
console.log(ids.length, 'miniaturas');
