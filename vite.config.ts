import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
let v = 'local';
try { v = execSync('git rev-list --count HEAD').toString().trim() + '.' + execSync('git rev-parse --short HEAD').toString().trim(); } catch { /* sin git */ }
export default defineConfig({ test: { testTimeout: 90000 }, server: { proxy: { '/sala': { target: 'ws://localhost:8787', ws: true } } }, define: { __VERSION__: JSON.stringify(process.env.VERSION ?? v) }, build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
