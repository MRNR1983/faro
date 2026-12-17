import { origenPublico } from '../lib/origen';
import type { APIRoute } from 'astro';
import { locales } from '../i18n/ui';
import { localePath } from '../i18n/utils';
import { obtenerNotas } from '../lib/notas';

export const prerender = false;

const FIJAS = ['/', '/manifiesto', '/metodologia', '/privacidad', '/terminos', '/soberania', '/historias', '/archivo', '/contacto', '/instalar'];
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c] as string));

export const GET: APIRoute = async ({ url, request }) => {
  let notas: { id: string; fecha: string }[] = [];
  try { notas = (await obtenerNotas()).filter(n => n.origen === 'servidor').map(n => ({ id: n.id, fecha: n.versiones?.at(-1)?.fecha ?? n.fecha })); } catch { notas = []; }
  const entradas: { loc: string; lastmod?: string }[] = [
    ...FIJAS.flatMap(p => locales.map(l => ({ loc: new URL(localePath(l, p), origenPublico(request, url)).href }))),
    ...notas.flatMap(n => locales.map(l => ({ loc: new URL(localePath(l, `/nota/${encodeURIComponent(n.id)}`), origenPublico(request, url)).href, lastmod: n.fecha }))),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entradas.map(e => `  <url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${esc(new Date(e.lastmod).toISOString())}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
};
