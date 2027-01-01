import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
let v = 'local';
try { v = execSync('git rev-list --count HEAD').toString().trim() + '.' + execSync('git rev-parse --short HEAD').toString().trim(); } catch { }
// No usa el número de commit, porque cambia al aceptar un pull request aunque el juego sea el mismo. Los nombres de los jugadores son de cada computador y no cuentan.
const src = join(import.meta.dirname, 'src'), huella = createHash('sha256');
for (const f of (readdirSync(src, { recursive: true }) as string[]).map((x) => x.replaceAll('\\', '/')).filter((x) => /\.(ts|css|bin|json)$/.test(x) && !x.endsWith('.local.json')).sort()) { const b = readFileSync(join(src, f)); huella.update(f).update(f.endsWith('.bin') ? b : b.toString().replaceAll('\r\n', '\n')); }
export default defineConfig({ server: { proxy: { '/sala': { target: 'ws://localhost:8787', ws: true } } }, define: { __VERSION__: JSON.stringify(process.env.VERSION ?? v), __RED__: JSON.stringify(huella.digest('hex').slice(0, 10)) }, build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
