import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../../assets-build', import.meta.url));
const dst = fileURLToPath(new URL('../public/assets', import.meta.url));
rmSync(dst, { recursive: true, force: true });
cpSync(src, dst, { recursive: true });
console.log(`synced ${src} -> ${dst}`);
