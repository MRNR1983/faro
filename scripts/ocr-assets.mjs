import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const destino = join(process.cwd(), 'public', 'ocr');
const idiomas = ['spa', 'eng', 'por'];
const variante = '4.0.0_best_int';

rmSync(destino, { recursive: true, force: true });
mkdirSync(join(destino, 'lang'), { recursive: true });

const dist = join(dirname(require.resolve('tesseract.js/package.json')), 'dist');
for (const f of ['tesseract.esm.min.js', 'worker.min.js']) cpSync(join(dist, f), join(destino, f));

const core = dirname(require.resolve('tesseract.js-core/package.json'));
for (const f of readdirSync(core).filter(f => /lstm\.wasm\.js$/.test(f))) cpSync(join(core, f), join(destino, f));

for (const l of idiomas) {
  const base = dirname(require.resolve(`@tesseract.js-data/${l}/package.json`));
  cpSync(join(base, variante, `${l}.traineddata.gz`), join(destino, 'lang', `${l}.traineddata.gz`));
}

console.log(`ocr: ${readdirSync(destino).length} archivos en public/ocr`);
