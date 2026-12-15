import type { APIRoute } from 'astro';
import { obtenerNota } from '../../lib/notas';
import QRCode from 'qrcode';
import { isLang, useTranslations } from '../../i18n/utils';
import { dateLocale, defaultLang } from '../../i18n/ui';
import { enIdioma } from '../../lib/historias';
import { anilloSVG, contar, dominante, COLORES } from '../../lib/anillo';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const FUENTES = ['DejaVuSans-Bold.ttf', 'DejaVuSansMono-Bold.ttf'].map(f => [path.join(process.cwd(), 'fonts', f), new URL(`../../../fonts/${f}`, import.meta.url).pathname].find(r => { try { return fs.existsSync(r); } catch { return false; } })).filter(Boolean) as string[];
const FORMATOS = { horizontal: { w: 1200, h: 630 }, cuadrado: { w: 1080, h: 1080 }, vertical: { w: 1080, h: 1920 } } as const;
type Formato = keyof typeof FORMATOS;
const SANS = 'DejaVu Sans, Helvetica, Arial, sans-serif';
const MONO = 'DejaVu Sans Mono, monospace';

const xml = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c] as string));
const lineas = (texto: string, porLinea: number, max: number) => {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let actual = '';
  for (const p of palabras) {
    if ((actual + ' ' + p).trim().length > porLinea) { out.push(actual.trim()); actual = p; } else actual += ' ' + p;
    if (out.length === max) break;
  }
  if (out.length < max && actual.trim()) out.push(actual.trim());
  if (out.length === max && palabras.join(' ').length > out.join(' ').length) out[max - 1] = out[max - 1].replace(/\s*\S*$/, '') + '…';
  return out;
};
const bloqueTexto = (x: number, y: number, ls: string[], tam: number, alto: number, color: string, familia = SANS, peso = 'bold') =>
  `<text x="${x}" y="${y}" font-family="${familia}" font-weight="${peso}" font-size="${tam}" fill="${color}">${ls.map((l, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : alto}">${xml(l)}</tspan>`).join('')}</text>`;

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const id = String(params.path ?? '').replace(/\.png$/, '');
  const pedido = url.searchParams.get('lang');
  const lang = isLang(pedido) ? pedido : defaultLang;
  const formato: Formato = (Object.keys(FORMATOS) as Formato[]).includes(url.searchParams.get('formato') as Formato) ? url.searchParams.get('formato') as Formato : 'horizontal';
  const { w, h } = FORMATOS[formato];
  const t = useTranslations(lang);
  let titulo = t('og.title');
  let resumen = t('og.sub');
  let fuentesTxt = url.host;
  let analizado = '';
  let conteo = { favor: 0, contra: 0, sin: 0 };
  let hayNota = false;

  if (id && !id.startsWith('local-') && id !== 'inicio') {
    const nota = await obtenerNota(id);
    if (nota) {
      hayNota = true;
      const propio = (nota.idioma ?? '').slice(0, 2) === lang ? nota.analisis.lenguaje?.titular?.texto : '';
      titulo = propio || enIdioma(nota.analisis.traduccion?.tema, lang, nota.tema_principal || nota.resumen || nota.ideas[0]?.enunciado || id);
      resumen = enIdioma(nota.analisis.traduccion?.resumen, lang, nota.resumen);
      conteo = contar(nota.ideas);
      const fechaUltima = nota.versiones.at(-1)?.fecha ?? nota.fecha;
      analizado = `${t('og.analyzed')}: ${new Date(fechaUltima).toLocaleString(dateLocale[lang], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC`;
      const dominios = new Set<string>();
      nota.ideas.forEach(i => (i.fuentes ?? []).forEach((f: string) => { try { dominios.add(new URL(f).hostname.replace(/^www\./, '')); } catch {} }));
      fuentesTxt = [...dominios].slice(0, 3).join(' · ') || t('og.noSources');
    }
  }

  const destino = hayNota ? `${url.origin}/${lang}/nota/${encodeURIComponent(id)}` : `${url.origin}/${lang}/`;
  const etiquetas = { favor: t('ring.favor'), contra: t('ring.contra'), sin: t('ring.sin') };
  const m = formato === 'horizontal' ? 64 : 80;
  const marca = `<circle cx="${m + 14}" cy="${m + 26}" r="14" fill="#111"/><text x="${m + 40}" y="${m + 44}" font-family="${SANS}" font-weight="900" font-size="52" fill="#111">DS</text><circle cx="${m + 136}" cy="${m + 38}" r="7" fill="${COLORES.contra}"/>`;
  const conteoTxt = (x: number, y: number, tam: number, alto: number) => (['favor', 'contra', 'sin'] as const).slice().sort((a, b) => conteo[b] - conteo[a]).map((k, i) =>
    `<text x="${x}" y="${y + i * alto}" font-family="${MONO}" font-weight="bold" font-size="${tam}" fill="${COLORES[k] === COLORES.sin ? '#555' : COLORES[k]}">${conteo[k]} ${xml(etiquetas[k].toUpperCase())}</text>`).join('');

  let cuerpo = '';
  if (formato === 'horizontal') {
    const tit = lineas(titulo, 30, 3);
    const anillo = hayNota ? anilloSVG(conteo, { tam: 220, etiqueta: etiquetas[dominante(conteo)], fuente: SANS }) : '';
    const qr = await QRCode.toString(destino, { type: 'svg', margin: 0, width: 110 });
    cuerpo = `${marca}
      ${bloqueTexto(m, 210, tit, 46, 58, '#111')}
      ${hayNota ? conteoTxt(m, 210 + tit.length * 58 + 30, 26, 38) : bloqueTexto(m, 210 + tit.length * 58 + 20, lineas(resumen, 50, 2), 26, 36, '#555', SANS, 'normal')}
      ${anillo ? `<g transform="translate(${w - m - 220}, 70)">${anillo}</g>` : ''}
      <text x="${m}" y="${h - 86}" font-family="${MONO}" font-size="20" fill="#111">${xml(analizado)}</text>
      <text x="${m}" y="${h - 56}" font-family="${MONO}" font-size="20" fill="#555">${xml(t('og.sources'))}: ${xml(fuentesTxt)}</text>
      <g transform="translate(${w - m - 110}, ${h - m - 110})">${qr}</g>`;
  } else {
    const vertical = formato === 'vertical';
    const tamAnillo = vertical ? 480 : 360;
    const tit = lineas(titulo, vertical ? 24 : 30, vertical ? 5 : 3);
    const tamTit = vertical ? 64 : 52;
    const yTit = vertical ? 300 : 230;
    const yAnillo = yTit + tit.length * (tamTit * 1.25) + (vertical ? 60 : 30);
    const anillo = hayNota ? anilloSVG(conteo, { tam: tamAnillo, etiqueta: etiquetas[dominante(conteo)], fuente: SANS }) : '';
    const qrTam = vertical ? 200 : 150;
    const qr = await QRCode.toString(destino, { type: 'svg', margin: 0, width: qrTam });
    const xConteo = m + tamAnillo + 50;
    const res = vertical ? lineas(resumen, 40, 5) : [];
    const yRes = yAnillo + tamAnillo + (vertical ? 90 : 60);
    cuerpo = `${marca}
      ${bloqueTexto(m, yTit, tit, tamTit, Math.round(tamTit * 1.25), '#111')}
      ${anillo ? (vertical ? `<g transform="translate(${(w - tamAnillo) / 2}, ${yAnillo})">${anillo}</g>` : `<g transform="translate(${m}, ${yAnillo})">${anillo}</g>${conteoTxt(xConteo, yAnillo + 120, 34, 60)}`) : ''}
      ${vertical && hayNota ? conteoTxt(m, yAnillo + tamAnillo + 60, 36, 56) : ''}
      ${bloqueTexto(m, vertical ? yRes + 150 : yRes, res, vertical ? 34 : 28, vertical ? 48 : 40, '#444', SANS, 'normal')}
      <text x="${m}" y="${h - m - qrTam + 30}" font-family="${MONO}" font-size="${vertical ? 26 : 22}" fill="#111">${xml(analizado)}</text>
      ${bloqueTexto(m, h - m - qrTam + 75, lineas(`${t('og.sources')}: ${fuentesTxt}`, vertical ? 44 : 44, 2), vertical ? 26 : 22, vertical ? 36 : 30, '#555', MONO, 'normal')}
      <text x="${m}" y="${h - m}" font-family="${MONO}" font-size="${vertical ? 26 : 22}" fill="#555">${xml(t('og.cta'))}</text>
      <g transform="translate(${w - m - qrTam}, ${h - m - qrTam})">${qr}</g>`;
  }

  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#ffffff"/><rect x="0" y="0" width="${w}" height="16" fill="#111"/>${cuerpo}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: w }, font: { fontFiles: FUENTES, loadSystemFonts: FUENTES.length === 0, defaultFontFamily: 'DejaVu Sans' } }).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=600, s-maxage=600' } });
};
