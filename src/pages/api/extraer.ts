import { textoSuficiente } from '../../lib/texto-minimo';
import type { APIRoute } from 'astro';
import { extraerNota, ErrorFaro } from '../../lib/analisis';
import { ipDe, limitar, urlPublica, respuestaJSON } from '../../lib/proteccion';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const limite = limitar(`extraer:${ipDe(request, clientAddress)}`, 10, 10 * 60 * 1000);
  if (!limite.ok) return respuestaJSON({ error: `Demasiadas solicitudes. Intenta de nuevo en ${limite.reintentar} s.`, codigo: 'limite', reintentar: limite.reintentar }, 429, { 'Retry-After': String(limite.reintentar) });
  let cuerpo: any;
  try { cuerpo = await request.json(); } catch { return respuestaJSON({ error: 'Solicitud inválida.', codigo: 'invalida' }, 400); }
  const entrada: { url?: string; text?: string; origen?: 'imagen' | 'audio' } = {};
  if (cuerpo?.url) {
    const url = urlPublica(cuerpo.url);
    if (!url) return respuestaJSON({ error: 'El link no es válido. Usa una dirección pública que empiece con http o https.', codigo: 'link' }, 400);
    entrada.url = url;
  } else if (typeof cuerpo?.text === 'string') {
    const texto = cuerpo.text.trim();
    if (!textoSuficiente(texto)) return respuestaJSON({ error: 'El texto es muy corto. Escribe al menos una frase completa.', codigo: 'corto' }, 400);
    entrada.text = texto.slice(0, 20000);
    if (cuerpo.origen === 'imagen' || cuerpo.origen === 'audio') entrada.origen = cuerpo.origen;
  } else {
    return respuestaJSON({ error: 'Falta URL o texto.', codigo: 'falta' }, 400);
  }
  try {
    const data = await extraerNota(entrada);
    return respuestaJSON({ success: true, data });
  } catch (error: any) {
    if (!(error instanceof ErrorFaro)) console.error('[faro] API:', error);
    return respuestaJSON({ error: error.message, codigo: error instanceof ErrorFaro ? error.codigo : 'servidor' }, error instanceof ErrorFaro ? error.status : 500);
  }
};
