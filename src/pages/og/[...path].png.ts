import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { loadTemas, loadPosturasPorTema, loadNota, balance, fechaHumana } from '../../lib/data';

export const prerender = false;

function wrapText(text: string, maxLength: number): string[] {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';
  for (const word of words) {
    if ((currentLine + word).length > maxLength) {
      lines.push(currentLine.trim());
      currentLine = word + ' ';
    } else {
      currentLine += word + ' ';
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines;
}

export const GET: APIRoute = async ({ params }) => {
  const pathStr = params.path;
  if (!pathStr) return new Response('Not found', { status: 404 });
  
  const parts = pathStr.split('/');
  const tipo = parts[0]; // "tema" o "nota"
  const slug = parts[1];
  const version = parts[2] || '';
  
  let titulo = '';
  let textoCita = '';
  let fecha = '';
  let urlDestino = '';
  let semaforoColor = '#111';
  let semaforoTexto = '';

  if (tipo === 'tema') {
    const tema = loadTemas().find(t => t.slug === slug);
    if (!tema) return new Response('Tema no encontrado', { status: 404 });
    const posturas = loadPosturasPorTema(slug);
    if (posturas.length === 0) return new Response('Sin posturas', { status: 404 });
    
    const postura = posturas[posturas.length - 1];
    textoCita = postura.cita;
    fecha = fechaHumana(postura.fecha);
    urlDestino = `evidencia.example/tema/${slug}/${tema.snapshot}`;
    const b = balance(postura);
    titulo = `TEMA · Balance +${b.pos} / -${b.neg}`;

  } else if (tipo === 'nota') {
    const nota = loadNota(slug);
    if (!nota) return new Response('Nota no encontrada', { status: 404 });
    
    const ideaIndex = version ? parseInt(version) - 1 : 0;
    const idea = nota.ideas[ideaIndex] || nota.ideas[0];
    
    textoCita = idea.idea;
    fecha = fechaHumana(nota.fecha);
    urlDestino = `evidencia.example/nota/${slug}#idea-${ideaIndex + 1}`;
    
    if (idea.estado_evidencia === 'SI') {
      semaforoColor = '#17603a'; semaforoTexto = 'EVIDENCIA A FAVOR';
    } else if (idea.estado_evidencia === 'NO') {
      semaforoColor = '#8a1a1a'; semaforoTexto = 'EVIDENCIA EN CONTRA';
    } else {
      semaforoColor = '#6b6b6b'; semaforoTexto = 'SIN EVIDENCIA EN LA NOTA';
    }
    titulo = `NOTA · ${semaforoTexto}`;
  } else {
    return new Response('Ruta no valida', { status: 404 });
  }

  const citaLimpia = textoCita.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const lineasCita = wrapText(`“${citaLimpia}”`, 40);
  const textoCitaSVG = lineasCita.slice(0, 5).map((linea, i) => 
    `<tspan x="80" dy="${i === 0 ? 0 : 60}">${linea}</tspan>`
  ).join('');

  const svg = `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="630" fill="#faf9f6"/>
      <text x="80" y="100" font-family="monospace" font-size="28" fill="#6b6b6b">${fecha}</text>
      <text x="80" y="150" font-family="sans-serif" font-size="20" font-weight="bold" fill="${semaforoColor}">${titulo}</text>
      <text x="80" y="260" font-family="sans-serif" font-size="44" font-weight="500" fill="#111" line-height="1.2">
        ${textoCitaSVG}
      </text>
      <text x="80" y="560" font-family="sans-serif" font-size="20" font-weight="bold" fill="#111">Ver contexto completo en la web →</text>
      <text x="80" y="590" font-family="monospace" font-size="20" fill="#6b6b6b">${urlDestino}</text>
    </svg>`;
    
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
