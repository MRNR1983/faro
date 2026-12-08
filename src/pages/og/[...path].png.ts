import type { APIRoute } from 'astro';
import sharp from 'sharp';
import QRCode from 'qrcode';
import fs from 'node:fs';
import path from 'node:path';
import { loadTemas, loadPosturasPorTema, loadNota, balance, fechaHumana } from '../../lib/data';

export const prerender = false;

// Función para leer el logo local y convertirlo a base64 (para incrustarlo en el SVG)
function getLogoBase64(): string {
  try {
    const logoPath = path.resolve('public/logo-disrupthings.png'); // Asegúrate de que el nombre coincida
    if (fs.existsSync(logoPath)) {
      const logoBuffer = fs.readFileSync(logoPath);
      return `data:image/png;base64,${logoBuffer.toString('base64')}`;
    }
    return '';
  } catch (e) {
    console.warn('⚠️ No se pudo cargar el logo de Disrupthings para la tarjeta OG. Usando texto por defecto.');
    return '';
  }
}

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

export const GET: APIRoute = async ({ params, url }) => {
  const pathStr = params.path;
  if (!pathStr) return new Response('Not found', { status: 404 });
  
  const parts = pathStr.split('/');
  const tipo = parts[0];
  const slug = parts[1];
  const version = parts[2] || '';
  
  let textoCita = '';
  let fecha = '';
  let urlDestino = '';
  let semaforoColor = '#111';
  let semaforoTexto = '';
  let fuentesFavor = 0;
  let fuentesContra = 0;

  const baseUrl = url.origin;

  if (tipo === 'tema') {
    const tema = loadTemas().find(t => t.slug === slug);
    if (!tema) return new Response('Tema no encontrado', { status: 404 });
    const posturas = loadPosturasPorTema(slug);
    if (posturas.length === 0) return new Response('Sin posturas', { status: 404 });
    
    const postura = posturas[posturas.length - 1];
    textoCita = postura.cita;
    fecha = fechaHumana(postura.fecha);
    urlDestino = `${baseUrl}/tema/${slug}/${tema.snapshot}`;
    semaforoColor = '#17603a';
    semaforoTexto = 'RESUMEN DE POSTURAS';
  } else if (tipo === 'nota') {
    const nota = loadNota(slug);
    if (!nota) return new Response('Nota no encontrada', { status: 404 });
    
    const ideaIndex = version ? parseInt(version) - 1 : 0;
    const idea = nota.ideas[ideaIndex] || nota.ideas[0];
    
    textoCita = idea.idea_es || (idea as any).idea || 'Idea sin texto'; 
    fecha = fechaHumana(nota.fecha);
    urlDestino = `${baseUrl}/nota/${slug}#idea-${ideaIndex + 1}`;
    
    fuentesFavor = idea.fuentes_links?.length || 0;
    fuentesContra = idea.base_opinion_links?.length || 0;

    const estado = idea.estado_evidencia || '';
    if (estado.includes('A FAVOR')) {
      semaforoColor = '#00a651';
      semaforoTexto = 'EVIDENCIA A FAVOR';
    } else if (estado.includes('EN CONTRA') || estado.includes('CONTRADICHO')) {
      semaforoColor = '#ff3b30';
      semaforoTexto = 'FALSO O EN CONTRA';
    } else {
      semaforoColor = '#8e8e93';
      semaforoTexto = 'SIN EVIDENCIA';
    }
  } else {
    return new Response('Ruta no valida', { status: 404 });
  }

  const qrDataUrl = await QRCode.toDataURL(urlDestino, { margin: 1, width: 150, color: { dark: '#111111', light: '#ffffff' } });
  const qrBase64 = qrDataUrl.split(',')[1];
  const logoBase64 = getLogoBase64(); // Cargamos el logo local

  const citaLimpia = textoCita.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  
  const lineasCita = wrapText(`“${citaLimpia}”`, 38); 
  const textoCitaSVG = lineasCita.slice(0, 5).map((linea, i) => 
    `<tspan x="80" dy="${i === 0 ? 0 : 55}">${linea}</tspan>`
  ).join('');

  const textoFuentes = (fuentesFavor === 0 && fuentesContra === 0) 
    ? `Análisis de contexto web en proceso`
    : `${fuentesFavor} fuentes a favor  ·  ${fuentesContra} fuentes en contra`;

  // Parte del SVG que muestra el logo (si existe) o el texto por defecto
  const bloqueMarca = logoBase64 
    ? `<image href="${logoBase64}" x="700" y="525" width="160" height="50" preserveAspectRatio="xMidYMid meet" />` // Ajusta la posición y tamaño según tu logo
    : `<text x="840" y="548" font-family="system-ui, sans-serif" font-size="14" font-weight="bold" fill="#888" text-anchor="end">POWERED BY</text>
       <text x="840" y="568" font-family="system-ui, sans-serif" font-size="18" font-weight="900" fill="#111" text-anchor="end">DISRUPTHINGS</text>`;

  const svg = `
    <svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="630" fill="#ffffff"/>
      <rect width="1200" height="15" fill="${semaforoColor}"/>
      
      <text x="80" y="90" font-family="sans-serif" font-size="28" font-weight="900" fill="${semaforoColor}">${semaforoTexto}</text>
      <text x="80" y="125" font-family="monospace" font-size="20" fill="#6b6b6b">${fecha}</text>

      ${tipo === 'nota' ? `
        <text x="80" y="160" font-family="monospace" font-size="16" fill="#6b6b6b">${textoFuentes}</text>
      ` : ''}

      <text x="80" y="230" font-family="system-ui, -apple-system, sans-serif" font-size="44" font-weight="bold" fill="#111" line-height="1.2">
        ${textoCitaSVG}
      </text>

      <text x="80" y="485" font-family="sans-serif" font-size="15" fill="#888">Verificación basada en evidencia disponible a la fecha. Sujeto a nuevas actualizaciones.</text>

      <!-- Footer -->
      <rect x="80" y="520" width="780" height="60" fill="#f4f4f4" rx="8"/>
      <text x="100" y="555" font-family="system-ui, sans-serif" font-size="22" font-weight="900" fill="#111">FARO · Verificador IA</text>
      <text x="100" y="572" font-family="monospace" font-size="14" fill="#6b6b6b">${urlDestino}</text>
      
      <!-- Marca Disrupthings (Logo o Texto) -->
      ${bloqueMarca}

      <!-- QR Code -->
      <rect x="890" y="410" width="230" height="210" fill="#ffffff" rx="10" stroke="#e0e0e0" stroke-width="2"/>
      <image href="data:image/png;base64,${qrBase64}" x="935" y="425" width="140" height="140" />
      
      <text x="1005" y="585" font-family="sans-serif" font-size="13" font-weight="bold" fill="#111" text-anchor="middle">Recuerda escanear esta nota</text>
      <text x="1005" y="603" font-family="sans-serif" font-size="13" font-weight="bold" fill="#111" text-anchor="middle">para validar su vigencia</text>
    </svg>`;

  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
