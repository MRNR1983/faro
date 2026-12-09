import type { APIRoute } from 'astro';
import { loadNota } from '../../lib/data';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const id = params.path as string;
  let titulo = "FARO // INTELIGENCIA";
  let subtitulo = "Verificador de hechos";
  
  if (id && !id.startsWith('local-')) {
    const nota = loadNota(id);
    if (nota) {
      const resumen = typeof nota.resumen === 'string' ? nota.resumen : nota.resumen?.es;
      titulo = resumen.slice(0, 80) + '...';
      subtitulo = nota.ideas.filter(i => i.estado_evidencia?.includes('A FAVOR')).length + ' A FAVOR // ' + nota.ideas.filter(i => !i.estado_evidencia?.includes('A FAVOR')).length + ' EN CONTRA';
    }
  } else {
    titulo = "FARO // Verifica la noticia";
    subtitulo = "Analiza las afirmaciones y descubre la evidencia.";
  }

  const svg = `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff" />
      <rect x="0" y="0" width="1200" height="20" fill="#111" />
      
      <circle cx="80" cy="120" r="15" fill="#111" />
      <text x="110" y="135" font-family="Helvetica, Arial, sans-serif" font-weight="900" font-size="60" fill="#111">DS</text>
      <text x="190" y="135" font-family="Helvetica, Arial, sans-serif" font-weight="900" font-size="60" fill="#d32f2f">.</text>
      
      <text x="80" y="300" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="40" fill="#111">
        ${titulo.match(/.{1,35}(\s|$)/g)?.map((line, i) => `<tspan x="80" dy="${i === 0 ? 0 : 55}">${line}</tspan>`).join('')}
      </text>
      
      <text x="80" y="520" font-family="monospace" font-weight="bold" font-size="30" fill="#666">
        ${subtitulo}
      </text>
      
      <text x="80" y="580" font-family="monospace" font-size="20" fill="#999">
        FARO // LEE LA EVIDENCIA ANTES DE COMPARTIR
      </text>
    </svg>
  `;

  return new Response(svg, {
    headers: { 'Content-Type': 'image/svg+xml' }
  });
};
