import type { APIRoute } from 'astro';
import { verificarNota, ErrorFaro } from '../../lib/analisis';
import { ipDe, limitar, urlPublica, respuestaJSON } from '../../lib/proteccion';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const limite = limitar(`verificar:${ipDe(request, clientAddress)}`, 10, 10 * 60 * 1000);
  if (!limite.ok) return respuestaJSON({ error: `Demasiadas solicitudes. Intenta de nuevo en ${limite.reintentar} s.` }, 429, { 'Retry-After': String(limite.reintentar) });
  let cuerpo: any;
  try { cuerpo = await request.json(); } catch { return respuestaJSON({ error: 'Solicitud inválida.' }, 400); }
  if (cuerpo?.url !== 'texto' && !urlPublica(cuerpo?.url)) return respuestaJSON({ error: 'El link no es válido.' }, 400);
  if (!Array.isArray(cuerpo?.afirmaciones) || cuerpo.afirmaciones.length === 0 || cuerpo.afirmaciones.length > 10 || cuerpo.afirmaciones.some((a: unknown) => typeof a !== 'string' || a.length > 600)) {
    return respuestaJSON({ error: 'Selecciona entre 1 y 10 afirmaciones.' }, 400);
  }
  try {
    const r = await verificarNota(cuerpo);
    return respuestaJSON({ success: true, ...r });
  } catch (error: any) {
    return respuestaJSON({ error: error.message }, error instanceof ErrorFaro ? error.status : 500);
  }
};
