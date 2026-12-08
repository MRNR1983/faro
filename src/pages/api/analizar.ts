import type { APIRoute } from 'astro';
import { extraerTextoDeUrl } from '../../../scripts/scraper';
import { procesarNotaCompleta } from '../../../scripts/pipeline';
import { loadTodasLasNotas } from '../../lib/data';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    let input = body.texto;

    if (!input) return new Response(JSON.stringify({ error: 'No hay texto' }), { status: 400 });

    // --- NORMALIZADOR DE URLS ---
    // Si parece un link (tiene un punto) pero no empieza con http, le ponemos https://
    if (!input.startsWith('http://') && !input.startsWith('https://') && input.includes('.') && !input.includes(' ')) {
      input = 'https://' + input;
    }

    // 1. CACHÉ
    const notasExistentes = loadTodasLasNotas();
    const notaGuardada = notasExistentes.find(n => n.url === input);

    if (notaGuardada) {
      console.log('⚡ Nota recuperada desde la caché local.');
      return new Response(JSON.stringify({ ...notaGuardada, meta: { metodo_extraccion: 'cache' } }), { status: 200 });
    }

    // 2. PROCESAR NUEVA
    let contenidoALeer = input;
    let metodoExtraccion = 'texto_directo';

    if (input.startsWith('http')) {
      try {
        const result = await extraerTextoDeUrl(input);
        contenidoALeer = result.texto;
        metodoExtraccion = result.metodo;
      } catch (e: any) {
        return new Response(JSON.stringify({ error: `Fallo del Scraper: ${e.message}` }), { status: 500 });
      }
    }

    if (!contenidoALeer || contenidoALeer.length < 200) {
       return new Response(JSON.stringify({ error: 'El texto extraído es muy corto. Posible Paywall o bloqueo de la página.' }), { status: 500 });
    }

    console.log(`🧠 Texto obtenido (${contenidoALeer.length} chars). Procesando...`);
    
    const documento = await procesarNotaCompleta(contenidoALeer, input);

    if (!documento) {
      return new Response(JSON.stringify({ error: 'DeepSeek falló o el JSON era irreparable.' }), { status: 500 });
    }

    return new Response(JSON.stringify({ ...documento, meta: { metodo_extraccion: metodoExtraccion } }), { status: 200 });

  } catch (error: any) {
    console.error('❌ Error fatal:', error);
    return new Response(JSON.stringify({ error: `Error interno: ${error.message}` }), { status: 500 });
  }
};
