import { origenPublico } from '../../lib/origen';
import type { APIRoute } from 'astro';
import { obtenerNota } from '../../lib/notas';
import QRCode from 'qrcode';
import { isLang, useTranslations } from '../../i18n/utils';
import { dateLocale, defaultLang } from '../../i18n/ui';
import { enIdioma } from '../../lib/historias';
import { contar, COLORES, TEXTO } from '../../lib/anillo';
import { espacioSVG, puntosDeNota, qrConCinta } from '../../lib/espacio';
import { calcularSellos, ICONOS, numeroSello } from '../../lib/sellos';
import { fuentesUnicas } from '../../lib/fuentes';
import { logoGrupo } from '../../lib/logo';
import { agruparParaTarjeta, porQue, dominios } from '../../lib/tarjeta';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const FUENTES = ['DejaVuSans-Bold.ttf', 'DejaVuSans.ttf', 'DejaVuSansMono-Bold.ttf', 'DejaVuSansMono.ttf'].map(f => [path.join(process.cwd(), 'fonts', f), new URL(`../../../fonts/${f}`, import.meta.url).pathname].find(r => { try { return fs.existsSync(r); } catch { return false; } })).filter(Boolean) as string[];
const FORMATOS = {
  horizontal: { w: 1200, h: 630, m: 48, porEstado: 1, anillo: 40, vw: 330, vh: 250, qr: 150, tit: 30, af: 19, chars: 70, lineasFrase: 1, lineasEstado: 1, lineasTit: 2 },
  cuadrado: { w: 1080, h: 1080, m: 72, porEstado: 1, anillo: 52, vw: 400, vh: 300, qr: 190, tit: 40, af: 27, chars: 62, lineasFrase: 2, lineasEstado: 2, lineasTit: 4 },
  publicacion: { w: 1080, h: 1350, m: 72, porEstado: 2, anillo: 52, vw: 400, vh: 300, qr: 190, tit: 40, af: 27, chars: 62, lineasFrase: 2, lineasEstado: 2, lineasTit: 4 },
  vertical: { w: 1080, h: 1920, m: 80, porEstado: 3, anillo: 64, vw: 860, vh: 560, qr: 250, tit: 54, af: 30, chars: 54, lineasFrase: 2, lineasEstado: 2, lineasTit: 3 },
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

export const GET: APIRoute = async ({ params, url, request }) => {
  const id = String(params.path ?? '').replace(/\.png$/, '');
  const pedido = url.searchParams.get('lang');
  const lang = isLang(pedido) ? pedido : defaultLang;
  const formato: Formato = (Object.keys(FORMATOS) as Formato[]).includes(url.searchParams.get('formato') as Formato) ? url.searchParams.get('formato') as Formato : 'horizontal';
  const F = FORMATOS[formato];
  const { w, h, m } = F;
  const t = useTranslations(lang);
  const estadoTxt = { favor: t('note.favor'), contra: t('note.against'), sin: t('note.noEvidence') };
  const nota = id && !id.startsWith('local-') && id !== 'inicio' ? await obtenerNota(id) : null;
  const destino = nota ? `${origenPublico(request, url)}/${lang}/nota/${encodeURIComponent(id)}` : `${origenPublico(request, url)}/${lang}/`;
  const marca = `<g transform="translate(${m}, ${m})">${logoGrupo({ alto: formato === 'horizontal' ? 44 : 52, id: 'haz-og' })}</g>`;
  let cuerpo = '';

  if (!nota) {
    const qr = await QRCode.toString(destino, { type: 'svg', margin: 0, width: 140 });
    cuerpo = `${marca}${texto(m, m + 180, lineas(t('og.title'), Math.round(F.chars * 0.6), 3), F.tit + 8, Math.round((F.tit + 8) * 1.25), '#111', SANS, 'bold')}
      ${texto(m, m + 330, lineas(t('og.sub'), F.chars, 3), F.af, Math.round(F.af * 1.4), '#444')}
      <g transform="translate(${w - m - 140}, ${h - m - 140})">${qr}</g>`;
  } else {
    const propio = (nota.idioma ?? '').slice(0, 2) === lang ? nota.analisis.lenguaje?.titular?.texto : '';
    const titulo = propio ? `“${propio}”` : enIdioma(nota.analisis.traduccion?.tema, lang, nota.tema_principal || nota.resumen || nota.ideas[0]?.enunciado || id);
    const conteo = contar(nota.ideas);
    const fecha = new Date(nota.versiones.at(-1)?.fecha ?? nota.fecha).toLocaleString(dateLocale[lang], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
    const horizontal = formato === 'horizontal';
    const semaforo = espacioSVG(puntosDeNota(nota), { ancho: F.vw, alto: F.vh, textos: { favor: t('ring.favor'), contra: t('ring.contra'), sin: t('ring.sin') }, fuente: SANS });
    const anchoSem = Number(semaforo.match(/width="(\d+(?:\.\d+)?)"/)?.[1] ?? 0);
    const altoSem = Number(semaforo.match(/height="(\d+(?:\.\d+)?)"/)?.[1] ?? 0);
    const junto = formato !== 'vertical';
    const xDer = horizontal ? w - m - anchoSem - 28 : w - m;
    const anchoTit = Math.round(((junto ? w - 2 * m - anchoSem - 28 : w - 2 * m) / (F.tit * 0.6)));
    const tit = lineas(titulo, anchoTit, F.lineasTit);
    const altoTit = Math.round(F.tit * 1.22);
    const yTit = m + (horizontal ? 92 : 110);
    const ySem = junto ? m + (horizontal ? 40 : 20) : yTit + (tit.length - 1) * altoTit + 20;
    const finCab = horizontal ? yTit + (tit.length - 1) * altoTit + 14 : junto ? Math.max(yTit + (tit.length - 1) * altoTit + 14, ySem + altoSem - 10) : ySem + altoSem;
    const tamA = F.af;
    const tamS = Math.round(tamA * 0.72);
    const altoS = Math.round(tamS * 1.9);
    const anchoSellos = w - 2 * m - F.qr - 28;
    const filasMax = horizontal ? 1 : Math.max(1, Math.floor((F.qr - tamA) / (altoS + 10)));
    const filasS: { x: number; fila: number; svg: string }[] = [];
    {
      const lista = calcularSellos(nota, lang);
      const medir = (txt: string) => Math.round(tamS * 1.3 + 14 + txt.length * tamS * 0.6 + 8);
      let x = 0, fila = 0, i = 0;
      for (; i < lista.length; i++) {
        const sl = lista[i];
        const num = numeroSello(sl, t as Parameters<typeof numeroSello>[1]);
        const etiqueta = `${t(`sello.${sl.clave}`)}${num ? ' ' + num : ''}`;
        const ancho = medir(etiqueta);
        if (x + ancho > anchoSellos) { if (fila + 1 >= filasMax) break; fila++; x = 0; }
        const col = sl.clave === 'falta' ? '#c62828' : '#444';
        const ic = Math.round(tamS * 1.25);
        filasS.push({ x, fila, svg: `<rect x="0.5" y="0.5" width="${ancho}" height="${altoS}" rx="6" fill="none" stroke="${sl.clave === 'falta' ? '#c62828' : '#bdbdbd'}" stroke-width="1"/><svg x="8" y="${(altoS - ic) / 2}" width="${ic}" height="${ic}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${ICONOS[sl.clave]}</svg><text x="${ic + 14}" y="${altoS / 2}" dominant-baseline="central" font-family="${SANS}" font-size="${tamS}" fill="${col}">${xml(etiqueta)}</text>` });
        x += ancho + 10;
      }
      if (i < lista.length && filasS.length) {
        const ult = filasS.pop()!;
        filasS.push({ x: ult.x, fila: ult.fila, svg: `<rect x="0.5" y="0.5" width="${Math.round(tamS * 2.6)}" height="${altoS}" rx="6" fill="none" stroke="#bdbdbd" stroke-width="1"/><text x="${Math.round(tamS * 1.3)}" y="${altoS / 2}" dominant-baseline="central" text-anchor="middle" font-family="${SANS}" font-size="${tamS}" fill="#444">+${lista.length - i + 1}</text>` });
      }
    }
    const nFilasS = filasS.length ? Math.max(...filasS.map(f => f.fila)) + 1 : 0;
    const altoBloqueS = nFilasS ? nFilasS * altoS + (nFilasS - 1) * 10 : 0;
    const pie = horizontal ? h - m - 34 - (altoBloqueS ? altoBloqueS + 12 : 0) : h - m - F.qr - 24;
    const altoA = Math.round(tamA * 1.34);
    const tamM = Math.round(tamA * 0.8);
    const separacion = horizontal ? 12 : 28;
    let y = finCab + (horizontal ? 30 : 60);
    const piezas: string[] = [];
    const grupos = agruparParaTarjeta(nota.ideas, F.porEstado, 3);
    const altoMin = 2 * altoA + Math.round(tamM * 1.25) + separacion;
    for (const [gi, g] of grupos.entries()) {
      const color = COLORES[g.k];
      const colorTexto = TEXTO[g.k];
      const reserva = (grupos.length - gi - 1) * altoMin;
      let mostradasG = 0;
      for (const [n, i] of g.mostradas.entries()) {
        const motivo = i.porque ? i.porque : i.matiz ? porQue(i.matiz, 150) : porQue(i.explicacion ?? '', 150);
        const etiqueta = estadoTxt[g.k] + (i.matiz ? ` · ${t('flag.matiz').toLowerCase()}` : '') + (motivo ? ':' : '');
        const doms = dominios(fuentesUnicas(i.fuentes ?? []), 3);
        const fuentesLinea = doms.length ? `${t('card.src')}: ${doms.join(' · ')}` : t('card.noSrc');
        let conFalta = Array.isArray(i.falta) && i.falta.length > 0;
        const medir = (lf: number, le: number) => {
          const fr = lineas(`“${i.enunciado ?? ''}”`, F.chars, lf);
          const es = lineas(`${etiqueta}${motivo ? ' ' + motivo : ''}`, F.chars, le);
          return { frase: fr, estado: es, falta: conFalta ? lineas(`${t('lqf.corto')}: ${i.falta![0].dato}`, Math.round(F.chars * 1.1), 1) : [], alto: (fr.length + es.length) * altoA + Math.round(tamM * 1.25) + separacion + (conFalta ? Math.round(tamM * 1.5) : 0) };
        };
        const holgura = horizontal ? 6 : 30;
        const cabe = (a: number) => y + a - separacion <= pie - holgura - reserva;
        let medida = medir(F.lineasFrase, F.lineasEstado);
        if (!cabe(medida.alto)) medida = medir(1, 1);
        if (!cabe(medida.alto) && conFalta) { conFalta = false; medida = medir(1, 1); }
        if (!cabe(medida.alto) && (n > 0 || y + medida.alto - separacion > pie - holgura)) break;
        const { frase, estado, alto } = medida;
        piezas.push(`<rect x="${m}" y="${y - tamA}" width="3" height="${alto - separacion}" fill="${color}"/>`);
        piezas.push(texto(m + 20, y, frase, tamA, altoA, '#111', SANS, 'normal'));
        const yE = y + frase.length * altoA;
        piezas.push(`<text x="${m + 20}" y="${yE}" font-family="${SANS}" font-size="${tamA}" fill="#444">${estado.map((l, k) => `<tspan x="${m + 20}" dy="${k === 0 ? 0 : altoA}">${k === 0 && l.startsWith(etiqueta) ? `<tspan font-weight="bold" fill="${colorTexto}">${xml(etiqueta)}</tspan>${xml(l.slice(etiqueta.length))}` : xml(l)}</tspan>`).join('')}</text>`);
        let yF = yE + (estado.length - 1) * altoA + Math.round(tamM * 1.4);
        if (medida.falta.length) {
          piezas.push(`<rect x="${m + 18}" y="${yF - tamM - 4}" width="${xDer - m - 18}" height="${Math.round(tamM * 1.45)}" rx="6" fill="#f2f2f2"/>`);
          piezas.push(`<text x="${m + 26}" y="${yF}" font-family="${SANS}" font-size="${tamM}" fill="#111"><tspan font-weight="bold">${xml(t('lqf.corto'))}:</tspan>${xml(medida.falta[0].slice(t('lqf.corto').length + 1))}</text>`);
          yF += Math.round(tamM * 1.5);
        }
        const restoG = g.mostradas.length + g.resto - (n + 1);
        const ultimaVisible = n === g.mostradas.length - 1 || !cabe(altoMin + alto);
        piezas.push(texto(m + 20, yF, lineas(fuentesLinea, Math.round(F.chars * (ultimaVisible && restoG ? 0.95 : 1.2)), 1), tamM, tamM, '#666', MONO));
        y += alto;
        mostradasG++;
        if (ultimaVisible) {
          if (restoG > 0) piezas.push(`<text x="${xDer}" y="${yF}" text-anchor="end" font-family="${SANS}" font-weight="bold" font-size="${tamM}" fill="${colorTexto}">${xml(t('card.seeMoreState', { n: restoG }))}</text>`);
          break;
        }
      }
      if (!mostradasG) break;
    }
    const pieTxt = `${fecha} · ${t('aviso.corto')}`;
    const tamPie = Math.min(tamM, Math.floor((w - 2 * m - F.qr - 28) / (pieTxt.length * 0.62)));
    const qr = qrConCinta(await QRCode.toString(destino, { type: 'svg', margin: 0 }), t('card.qrCta'), F.qr, SANS);
    const yQr = h - m - F.qr;
    cuerpo = `${marca}
      ${texto(m, yTit, tit, F.tit, altoTit, '#111', SANS, 'bold')}
      <g transform="translate(${junto ? w - m - anchoSem : (w - anchoSem) / 2}, ${ySem})">${semaforo}</g>
      ${piezas.join('')}
      <g transform="translate(${w - m - F.qr}, ${yQr})">${qr}</g>
      ${filasS.map(f => `<g transform="translate(${m + f.x}, ${h - m - tamM - 18 - altoBloqueS + f.fila * (altoS + 10)})">${f.svg}</g>`).join('')}
      <text x="${m}" y="${h - m}" font-family="${MONO}" font-size="${tamPie}" fill="#555">${xml(pieTxt)}</text>`;
  }

  const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#ffffff"/><rect x="0" y="0" width="${w}" height="14" fill="#111"/>${cuerpo}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: w }, font: { fontFiles: FUENTES, loadSystemFonts: FUENTES.length === 0, defaultFontFamily: 'DejaVu Sans' } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=600, s-maxage=600' } });
};
