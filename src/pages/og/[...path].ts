import type { APIRoute } from 'astro';
import { obtenerNota } from '../../lib/notas';
import QRCode from 'qrcode';
import { isLang, useTranslations } from '../../i18n/utils';
import { dateLocale, defaultLang } from '../../i18n/ui';
import { enIdioma } from '../../lib/historias';
import { anilloSVG, contar, COLORES } from '../../lib/anillo';
import { ordenarParaTarjeta, porQue, dominios, claveEstado } from '../../lib/tarjeta';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const FUENTES = ['DejaVuSans-Bold.ttf', 'DejaVuSans.ttf', 'DejaVuSansMono-Bold.ttf', 'DejaVuSansMono.ttf'].map(f => [path.join(process.cwd(), 'fonts', f), new URL(`../../../fonts/${f}`, import.meta.url).pathname].find(r => { try { return fs.existsSync(r); } catch { return false; } })).filter(Boolean) as string[];
const FORMATOS = {
  horizontal: { w: 1200, h: 630, m: 56, max: 2, anillo: 120, tit: 40, af: 25, chars: 72 },
  cuadrado: { w: 1080, h: 1080, m: 72, max: 3, anillo: 150, tit: 46, af: 29, chars: 56 },
  vertical: { w: 1080, h: 1920, m: 80, max: 8, anillo: 190, tit: 56, af: 32, chars: 50 },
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
    const anchoTit = Math.round(F.chars * (F.af / F.tit) * ((w - 2 * m - anilloTam - 30) / (w - 2 * m)));
    const tit = lineas(titulo, anchoTit, 3);
    const altoTit = Math.round(F.tit * 1.22);
    const yTit = m + 110;
    const finCab = Math.max(yTit + (tit.length - 1) * altoTit + 20, m + 40 + anilloTam);
    const pie = h - m - (formato === 'horizontal' ? 24 : 40);
    const tamA = F.af;
    const altoA = Math.round(tamA * 1.32);
    const tamM = Math.round(tamA * 0.82);
    const ideas = ordenarParaTarjeta(nota.ideas);
    let y = finCab + (formato === 'horizontal' ? 40 : 64);
    const piezas: string[] = [];
    let mostradas = 0;
    for (const i of ideas.slice(0, F.max)) {
      const k = claveEstado(i.estado_evidencia);
      const frase = lineas(`“${i.enunciado ?? ''}”`, F.chars, 2);
      const motivo = porQue(i.explicacion ?? '', 140);
      const estado = lineas(`${estadoTxt[k]}${motivo ? ': ' + motivo : ''}`, F.chars, formato === 'horizontal' ? 1 : 2);
      const doms = dominios(i.fuentes ?? [], 3);
      const fuentesLinea = doms.length ? `${t('card.src')}: ${doms.join(' · ')}` : t('card.noSrc');
      const separacion = formato === 'horizontal' ? 18 : 30;
      const alto = (frase.length + estado.length) * altoA + Math.round(tamM * 1.2) + separacion;
      if (y + alto - separacion > pie - 40 && mostradas > 0) break;
      const color = k === 'sin' ? '#555' : COLORES[k];
      piezas.push(`<rect x="${m}" y="${y - tamA}" width="6" height="${alto - separacion}" fill="${color}"/>`);
      piezas.push(texto(m + 22, y, frase, tamA, altoA, '#111', SANS, 'bold'));
      const yE = y + frase.length * altoA;
      const etiqueta = estadoTxt[k] + (motivo ? ':' : '');
      piezas.push(`<text x="${m + 22}" y="${yE}" font-family="${SANS}" font-size="${tamA}" fill="#333">${estado.map((l, n) => `<tspan x="${m + 22}" dy="${n === 0 ? 0 : altoA}">${n === 0 && l.startsWith(etiqueta) ? `<tspan font-weight="bold" fill="${color}">${xml(etiqueta)}</tspan>${xml(l.slice(etiqueta.length))}` : xml(l)}</tspan>`).join('')}</text>`);
      piezas.push(texto(m + 22, yE + (estado.length - 1) * altoA + Math.round(tamM * 1.35), lineas(fuentesLinea, Math.round(F.chars * 1.15), 1), tamM, tamM, '#555', MONO));
      y += alto;
      mostradas++;
    }
    const resto = nota.ideas.length - mostradas;
    cuerpo = `${marca}
      ${texto(m, yTit, tit, F.tit, altoTit, '#111', SANS, 'bold')}
      <g transform="translate(${w - m - anilloTam}, ${m + 20})">${anilloSVG(conteo, { tam: anilloTam, fuente: SANS })}</g>
      ${piezas.join('')}
      ${resto > 0 ? `<text x="${m}" y="${pie - 18}" font-family="${SANS}" font-weight="bold" font-size="${tamM}" fill="#111">${xml(resto === 1 ? t('card.more.one') : t('card.more', { n: resto }))}</text>` : ''}
      <text x="${m}" y="${pie + 22}" font-family="${MONO}" font-size="${tamM}" fill="#555">${xml(`${fecha} · ${url.host}`)}</text>`;
  }

  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#ffffff"/><rect x="0" y="0" width="${w}" height="14" fill="#111"/>${cuerpo}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: w }, font: { fontFiles: FUENTES, loadSystemFonts: FUENTES.length === 0, defaultFontFamily: 'DejaVu Sans' } }).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=600, s-maxage=600' } });
};
