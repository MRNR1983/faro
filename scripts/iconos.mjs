import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { medidasLogo, logoGrupo } from '../src/lib/logo.ts';

const lienzo = (lado, proporcion) => {
  const m = medidasLogo(100);
  const escala = (lado * proporcion) / m.ancho;
  const x = (lado - m.ancho * escala) / 2;
  const y = (lado - m.H * escala) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}"><rect width="100%" height="100%" fill="#ffffff"/><g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${escala.toFixed(4)})">${logoGrupo({ alto: 100, id: 'haz-icono' })}</g></svg>`;
};
const png = (svg, lado) => new Resvg(svg, { fitTo: { mode: 'width', value: lado } }).render().asPng();
const salidas = [['public/icono-192.png', 192, 0.86], ['public/icono-512.png', 512, 0.86], ['public/icono-maskable-512.png', 512, 0.66], ['public/apple-touch-icon.png', 180, 0.82]];
for (const [ruta, lado, prop] of salidas) writeFileSync(ruta, png(lienzo(lado, prop), lado));
const f = medidasLogo(60);
const dx = 22 - f.cx, dy = 50 - f.cy;
writeFileSync('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#ffffff"/><defs><linearGradient id="hf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#111111" stop-opacity="0.3"/><stop offset="1" stop-color="#111111" stop-opacity="0"/></linearGradient></defs><polygon points="${f.cx + dx},${f.cy + dy - 0.05 * f.H} 98,${f.cy + dy - 0.46 * f.H} 98,${f.cy + dy + 0.46 * f.H} ${f.cx + dx},${f.cy + dy + 0.05 * f.H}" fill="url(#hf)"/><circle cx="${f.cx + dx}" cy="${f.cy + dy}" r="${f.r}" fill="#111111"/><circle cx="${(f.cx + dx + f.r + 0.5 * f.H).toFixed(2)}" cy="${(f.base + dy - f.ra).toFixed(2)}" r="${f.ra.toFixed(2)}" fill="#d32f2f"/></svg>`);
console.log('iconos listos');
