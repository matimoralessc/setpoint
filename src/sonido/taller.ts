import { dado } from './onda';
import { todo, type Tomas } from './fabrica';

onmessage = (e: MessageEvent<{ fs: number; tomas: Tomas }>) => { for (const [n, x] of todo(e.data.tomas, e.data.fs, dado(20270115))) postMessage([n, x], { transfer: x.map((c) => c.buffer) }); postMessage(undefined); };
