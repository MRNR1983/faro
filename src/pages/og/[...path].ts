import type { APIRoute } from 'astro';
import { obtenerNota } from '../../lib/notas';
import QRCode from 'qrcode';
import { isLang, useTranslations } from '../../i18n/utils';
import { dateLocale, defaultLang } from '../../i18n/ui';
import { enIdioma } from '../../lib/historias';
import { anilloSVG, contar, COLORES } from '../../lib/anillo';
import { agruparParaTarjeta, porQue, dominios } from '../../lib/tarjeta';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const FUENTES = ['DejaVuSans-Bold.ttf', 'DejaVuSans.ttf', 'DejaVuSansMono-Bold.ttf', 'DejaVuSansMono.ttf'].map(f => [path.join(process.cwd(), 'fonts', f), new URL(`../../../fonts/${f}`, import.meta.url).pathname].find(r => { try { return fs.existsSync(r); } catch { return false; } })).filter(Boolean) as string[];
const FORMATOS = {
  horizontal: { w: 1200, h: 630, m: 52, porEstado: 1, anillo: 104, qr: 104, tit: 34, af: 21, chars: 92, lineasFrase: 1, lineasEstado: 1, lineasTit: 2 },
  cuadrado: { w: 1080, h: 1080, m: 72, porEstado: 1, anillo: 140, qr: 120, tit: 44, af: 27, chars: 62, lineasFrase: 2, lineasEstado: 2, lineasTit: 3 },
  vertical: { w: 1080, h: 1920, m: 80, porEstado: 3, anillo: 180, qr: 170, tit: 54, af: 30, chars: 54, lineasFrase: 2, lineasEstado: 2, lineasTit: 3 },
} as const;
type Formato = keyof typeof FORMATOS;
const SANS = 'DejaVu Sans, Helvetica, Arial, sans-serif';
const MONO = 'DejaVu Sans Mono, monospace';

const xml = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c] as string));
const lineas = (texto: string, porLinea: number, max: number) => {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let actual = '';
  let usadas = 0;
  for (const p of palabras) {
    if ((actual + ' ' + p).trim().length > porLinea && actual) {
      out.push(actual.trim());
      actual = p;
      if (out.length === max) break;
    } else actual += ' ' + p;
    usadas++;
  }
  if (out.length < max && actual.trim()) { out.push(actual.trim()); usadas = palabras.length; }
  if (usadas < palabras.length && out.length) out[out.length - 1] = out[out.length - 1].replace(/[\s,;:.]*\S*$/, '') + '…';
  return out;
};
const texto = (x: number, y: number, ls: string[], tam: number, alto: number, color: string, familia = SANS, peso = 'normal') =>
  `<text x="${x}" y="${y}" font-family="${familia}" font-weight="${peso}" font-size="${tam}" fill="${color}">${ls.map((l, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : alto}">${xml(l)}</tspan>`).join('')}</text>`;

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const id = String(params.path ?? '').replace(/\.png$/, '');
  const pedido = url.searchParams.get('lang');
  const lang = isLang(pedido) ? pedido : defaultLang;
  const formato: Formato = (Object.keys(FORMATOS) as Formato[]).includes(url.searchParams.get('formato') as Formato) ? url.searchParams.get('formato') as Formato : 'horizontal';
  const F = FORMATOS[formato];
  const { w, h, m } = F;
  const t = useTranslations(lang);
  const estadoTxt = { favor: t('note.favor'), contra: t('note.against'), sin: t('note.noEvidence') };
  const nota = id && !id.startsWith('local-') && id !== 'inicio' ? await obtenerNota(id) : null;
  const destino = nota ? `${url.origin}/${lang}/nota/${encodeURIComponent(id)}` : `${url.origin}/${lang}/`;
  const marca = `<circle cx="${m + 12}" cy="${m + 22}" r="12" fill="#111"/><text x="${m + 34}" y="${m + 38}" font-family="${SANS}" font-weight="bold" font-size="44" fill="#111">DS</text><circle cx="${m + 120}" cy="${m + 33}" r="6" fill="${COLORES.contra}"/>`;
  let cuerpo = '';

  if (!nota) {
    const qr = await QRCode.toString(destino, { type: 'svg', margin: 0, width: 140 });
    cuerpo = `${marca}${texto(m, m + 180, lineas(t('og.title'), Math.round(F.chars * 0.6), 3), F.tit + 8, Math.round((F.tit + 8) * 1.25), '#111', SANS, 'bold')}
      ${texto(m, m + 330, lineas(t('og.sub'), F.chars, 3), F.af, Math.round(F.af * 1.4), '#444')}
      <g transform="translate(${w - m - 140}, ${h - m - 140})">${qr}</g>`;
  } else {
    const propio = (nota.idioma ?? '').slice(0, 2) === lang ? nota.analisis.lenguaje?.titular?.texto : '';
    const titulo = propio || enIdioma(nota.analisis.traduccion?.tema, lang, nota.tema_principal || nota.resumen || nota.ideas[0]?.enunciado || id);
    const conteo = contar(nota.ideas);
    const fecha = new Date(nota.versiones.at(-1)?.fecha ?? nota.fecha).toLocaleString(dateLocale[lang], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
    const anilloTam = F.anillo;
    const horizontal = formato === 'horizontal';
    const derecha = horizontal ? anilloTam + F.qr + 24 : anilloTam;
    const anchoTit = Math.round(F.chars * (F.af / F.tit) * ((w - 2 * m - derecha - 30) / (w - 2 * m)));
    const tit = lineas(titulo, anchoTit, F.lineasTit);
    const altoTit = Math.round(F.tit * 1.22);
    const yTit = m + (horizontal ? 96 : 110);
    const finCab = Math.max(yTit + (tit.length - 1) * altoTit + 14, m + 20 + anilloTam);
    const pie = h - m - (horizontal ? 10 : F.qr + 20);
    const tamA = F.af;
    const altoA = Math.round(tamA * 1.34);
    const tamM = Math.round(tamA * 0.8);
    const separacion = horizontal ? 14 : 28;
    let y = finCab + (horizontal ? 34 : 60);
    const piezas: string[] = [];
    const grupos = agruparParaTarjeta(nota.ideas, F.porEstado, 3);
    let lleno = false;
    for (const g of grupos) {
      const color = g.k === 'sin' ? '#555' : COLORES[g.k];
      g.mostradas.forEach((i, n) => {
        const frase = lineas(`“${i.enunciado ?? ''}”`, F.chars, F.lineasFrase);
        const motivo = porQue(i.explicacion ?? '', 150);
        const etiqueta = estadoTxt[g.k] + (motivo ? ':' : '');
        const estado = lineas(`${etiqueta}${motivo ? ' ' + motivo : ''}`, F.chars, F.lineasEstado);
        const doms = dominios(i.fuentes ?? [], 3);
        const fuentesLinea = doms.length ? `${t('card.src')}: ${doms.join(' · ')}` : t('card.noSrc');
        const alto = (frase.length + estado.length) * altoA + Math.round(tamM * 1.25) + separacion;
        if (lleno || y + alto - separacion > pie - 30) { lleno = true; return; }
        piezas.push(`<rect x="${m}" y="${y - tamA}" width="5" height="${alto - separacion}" fill="${color}"/>`);
        piezas.push(texto(m + 20, y, frase, tamA, altoA, '#111', SANS, 'normal'));
        const yE = y + frase.length * altoA;
        piezas.push(`<text x="${m + 20}" y="${yE}" font-family="${SANS}" font-size="${tamA}" fill="#444">${estado.map((l, k) => `<tspan x="${m + 20}" dy="${k === 0 ? 0 : altoA}">${k === 0 && l.startsWith(etiqueta) ? `<tspan font-weight="bold" fill="${color}">${xml(etiqueta)}</tspan>${xml(l.slice(etiqueta.length))}` : xml(l)}</tspan>`).join('')}</text>`);
        const yF = yE + (estado.length - 1) * altoA + Math.round(tamM * 1.4);
        const ultima = n === g.mostradas.length - 1;
        piezas.push(texto(m + 20, yF, lineas(fuentesLinea, Math.round(F.chars * (ultima && g.resto ? 0.95 : 1.2)), 1), tamM, tamM, '#666', MONO));
        if (ultima && g.resto > 0) piezas.push(`<text x="${w - m}" y="${yF}" text-anchor="end" font-family="${SANS}" font-weight="bold" font-size="${tamM}" fill="${color}">${xml(t('card.seeMoreState', { n: g.resto }))}</text>`);
        y += alto;
      });
    }
    const qr = await QRCode.toString(destino, { type: 'svg', margin: 0, width: F.qr });
    cuerpo = `${marca}
      ${texto(m, yTit, tit, F.tit, altoTit, '#111', SANS, 'bold')}
      <g transform="translate(${w - m - anilloTam}, ${m + 10})">${anilloSVG(conteo, { tam: anilloTam, fuente: SANS })}</g>
      ${horizontal ? `<g transform="translate(${w - m - anilloTam - 24 - F.qr}, ${m + 10})">${qr}</g>` : `<g transform="translate(${w - m - F.qr}, ${h - m - F.qr})">${qr}</g>`}
      ${piezas.join('')}
      <text x="${m}" y="${horizontal ? h - m + 14 : h - m - 4}" font-family="${MONO}" font-size="${tamM}" fill="#555">${xml(`${fecha} · ${url.host}`)}</text>`;
  }

  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#ffffff"/><rect x="0" y="0" width="${w}" height="14" fill="#111"/>${cuerpo}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: w }, font: { fontFiles: FUENTES, loadSystemFonts: FUENTES.length === 0, defaultFontFamily: 'DejaVu Sans' } }).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=600, s-maxage=600' } });
};
