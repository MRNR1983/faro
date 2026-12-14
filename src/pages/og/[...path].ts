import type { APIRoute } from 'astro';
import { obtenerNota } from '../../lib/notas';
import QRCode from 'qrcode';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const FUENTES = ['DejaVuSans-Bold.ttf', 'DejaVuSansMono-Bold.ttf'].map(f => [path.join(process.cwd(), 'fonts', f), new URL(`../../../fonts/${f}`, import.meta.url).pathname].find(r => { try { return fs.existsSync(r); } catch { return false; } })).filter(Boolean) as string[];

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const crudo = String(params.path ?? '');
  const id = crudo.replace(/\.png$/, '');
  let titulo = "FARO // INTELIGENCIA";
  let subtitulo = "Verificador de hechos";
  let fuentesTxt = url.host;
  
  if (id && !id.startsWith('local-')) {
    const nota = await obtenerNota(id);
    if (nota) {
      const resumen = nota.resumen;
      titulo = resumen.slice(0, 80) + '...';
      
      const conEv = nota.ideas.filter(i => i.estado_evidencia?.includes('A FAVOR')).length;
      const sinEv = nota.ideas.filter(i => i.estado_evidencia?.includes('EN CONTRA')).length;
      const sinPruebas = nota.ideas.filter(i => !i.estado_evidencia?.includes('A FAVOR') && !i.estado_evidencia?.includes('EN CONTRA')).length;
      
      subtitulo = `${conEv} A FAVOR // ${sinEv} EN CONTRA // ${sinPruebas} SIN EVIDENCIA`;
      
      const fuentesSet = new Set<string>();
      nota.ideas.forEach(i => (i.fuentes ?? []).forEach((f: string) => {
          try { fuentesSet.add(new URL(f).hostname.replace('www.', '')); } catch(e){}
      }));
      fuentesTxt = Array.from(fuentesSet).slice(0, 3).join(' | ') || 'Sin fuentes externas';
    }
  } else {
    titulo = "FARO // Verifica la noticia";
    subtitulo = "Analiza las afirmaciones y descubre la evidencia.";
  }

  const xml = (v: string) => v.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c] as string));
  titulo = xml(titulo); subtitulo = xml(subtitulo); fuentesTxt = xml(fuentesTxt);
  const targetUrl = `${url.origin}/nota/${encodeURIComponent(id)}`;
  const qrSvg = await QRCode.toString(targetUrl, { type: 'svg', margin: 0, width: 120 });

  const svg = `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff" />
      <rect x="0" y="0" width="1200" height="20" fill="#111" />
      
      <circle cx="80" cy="120" r="15" fill="#111" />
      <polygon points="90,110 300,70 300,170 90,130" fill="rgba(17,17,17,0.06)" />
      <text x="110" y="135" font-family="DejaVu Sans, Helvetica, Arial, sans-serif" font-weight="900" font-size="60" fill="#111">DS</text>
      <circle cx="214" cy="128" r="8" fill="#d32f2f" />
      
      <text x="80" y="300" font-family="DejaVu Sans, Helvetica, Arial, sans-serif" font-weight="bold" font-size="40" fill="#111">
        ${titulo.match(/.{1,35}(\s|$)/g)?.map((line, i) => `<tspan x="80" dy="${i === 0 ? 0 : 55}">${line}</tspan>`).join('')}
      </text>
      
      <text x="80" y="480" font-family="DejaVu Sans Mono, monospace" font-weight="bold" font-size="28" fill="#666">
        ${subtitulo}
      </text>

      <text x="80" y="520" font-family="DejaVu Sans Mono, monospace" font-weight="bold" font-size="22" fill="#d32f2f">
        FUENTES: ${fuentesTxt}
      </text>
      
      <g transform="translate(980, 380)">
        ${qrSvg}
      </g>
      
      <text x="80" y="580" font-family="DejaVu Sans Mono, monospace" font-size="20" fill="#666">
        FARO // LEE LA EVIDENCIA ANTES DE COMPARTIR
      </text>
    </svg>
  `;

  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 }, font: { fontFiles: FUENTES, loadSystemFonts: FUENTES.length === 0, defaultFontFamily: 'DejaVu Sans' } }).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=600, s-maxage=600' } });
};
