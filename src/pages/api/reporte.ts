import type { APIRoute } from 'astro';
import { ipDe, limitar, respuestaJSON } from '../../lib/proteccion';
import { supabaseServer } from '../../lib/notas';

export const prerender = false;

const TIPOS = ['afirmacion', 'fuente', 'falta', 'quitar', 'sugerencia', 'otro'];

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const limite = limitar(`reporte:${ipDe(request, clientAddress)}`, 5, 10 * 60 * 1000);
  if (!limite.ok) return respuestaJSON({ guardado: false, codigo: 'limite' }, 429);
  let c: any;
  try { c = await request.json(); } catch { return respuestaJSON({ guardado: false, codigo: 'invalida' }, 400); }
  const id = String(c?.id ?? '').slice(0, 80);
  const pagina = String(c?.pagina ?? '').slice(0, 200);
  const tipo = TIPOS.includes(c?.tipo) ? c.tipo : 'otro';
  const texto = String(c?.texto ?? '').trim().slice(0, 1000);
  const correo = String(c?.correo ?? '').trim().toLowerCase().slice(0, 120);
  if ((id && !/^[\w-]+$/.test(id)) || !pagina.startsWith('/') || texto.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return respuestaJSON({ guardado: false, codigo: 'invalida' }, 400);
  const sb = supabaseServer();
  if (!sb) return respuestaJSON({ guardado: false, codigo: 'sin_base' }, 503);
  const ticket = `T-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const { error } = await sb.from('reportes').insert({ codigo: ticket, nota_id: id || null, pagina, tipo, texto, correo, verificado: false, estado: 'abierto', fecha: new Date().toISOString() });
  if (error) { console.error('[faro] reporte:', error.message); return respuestaJSON({ guardado: false, codigo: 'base' }, 500); }
  return respuestaJSON({ guardado: true, ticket });
};
