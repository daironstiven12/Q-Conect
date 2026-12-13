// npm run fotos
// For each public/destinos/<id>/cover.{jpg,jpeg,png}:
//   -> generate cover.webp (max width 1000, quality 80, EXIF orientation)
//   -> preserve original in originales/destinos/<id>/
// ffmpeg used for conversion. Originals are NOT deleted.
import { execFileSync } from 'node:child_process';
import { readdirSync, existsSync, mkdirSync, copyFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const DEST = join(ROOT, 'public', 'destinos');
const ORIG = join(ROOT, 'originales', 'destinos');
const EXTS = ['cover.jpg', 'cover.jpeg', 'cover.png'];

if (!existsSync(DEST)) { console.log('No public/destinos directory.'); process.exit(0); }

let made = 0;
for (const id of readdirSync(DEST)) {
  const dir = join(DEST, id);
  if (!statSync(dir).isDirectory()) continue;
  for (const ext of EXTS) {
    const src = join(dir, ext);
    if (!existsSync(src)) continue;
    const keep = join(ORIG, id);
    mkdirSync(keep, { recursive: true });
    copyFileSync(src, join(keep, ext));
    const out = join(dir, 'cover.webp');
    // ffmpeg: max width 1000, quality ~80, honor EXIF orientation
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', 'scale=1000:-1:force_original_aspect_ratio=decrease', '-q:v', '80', '-frames:v', '1', out]);
    console.log(`OK ${id}: ${ext} -> cover.webp (original -> originales/destinos/${id}/${ext})`);
    made++;
  }
}
console.log(`\nListo: ${made} imagen(es) procesada(s).`);
console.log('2 pasos para una foto nueva: (1) pon tu foto como public/destinos/<id>/cover.jpg (o .png/.jpeg); (2) corre `npm run fotos`.');
console.log('Para etiqueta "Foto" + credito propio, añade en src/data/creditos-fotos.json: "<id>": { "autor": "Foto: Dairon Orejuela", "licencia": "propia", "tipo": "propia" }.');
