import type { APIRoute } from 'astro';
import { obtenerNotas, actualizarAnalisis } from '../../lib/notas';
import { enlazarHistoria } from '../../lib/historias';
import { ipDe, limitar, respuestaJSON } from '../../lib/proteccion';

export const prerender = false;

const POR_LLAMADA = 3;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const limite = limitar(`historias:${ipDe(request, clientAddress)}`, 8, 10 * 60 * 1000);
  if (!limite.ok) return respuestaJSON({ error: `Demasiadas solicitudes. Intenta de nuevo en ${limite.reintentar} s.`, codigo: 'limite', reintentar: limite.reintentar }, 429, { 'Retry-After': String(limite.reintentar) });
  const notas = (await obtenerNotas()).filter(n => n.origen === 'servidor').sort((a, b) => a.fecha.localeCompare(b.fecha));
  const faltan = notas.filter(n => !n.analisis.traduccion);
  const hechas: { id: string; historia: string; estado: string }[] = [];
  const errores: { id: string; error: string }[] = [];
  for (const n of faltan.slice(0, POR_LLAMADA)) {
    try {
      const previas = notas.filter(o => o.id !== n.id && o.fecha <= n.fecha);
      const r = await enlazarHistoria({ id: n.id, fecha: n.fecha, tema: n.tema_principal, resumen: n.resumen, idioma: n.idioma, entidades: n.analisis.entidades ?? [] }, previas);
      n.analisis = { ...n.analisis, traduccion: r.traduccion, historia: r.historia };
      const error = await actualizarAnalisis(n.id, n.analisis);
      if (error) errores.push({ id: n.id, error }); else hechas.push({ id: n.id, historia: r.historia.id, estado: r.historia.estado });
    } catch (e: any) {
      errores.push({ id: n.id, error: String(e?.message ?? e).slice(0, 200) });
      break;
    }
  }
  return respuestaJSON({ success: errores.length === 0, fecha: new Date().toISOString(), hechas, errores, faltan: faltan.length - hechas.length });
};
