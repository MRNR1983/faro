import type { APIRoute } from 'astro';
import { obtenerNotas, actualizarAnalisis } from '../../lib/notas';
import { pedirJSON } from '../../lib/ia';
import { plazo } from '../../lib/red';
import { CATEGORIAS, normalizarCategoria } from '../../lib/categorias';

export const prerender = false;

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

export const GET: APIRoute = async ({ request }) => {
  const secreto = String(import.meta.env.CRON_SECRET ?? '').trim();
  const permitido = secreto ? request.headers.get('authorization') === `Bearer ${secreto}` : import.meta.env.DEV;
  if (!permitido) return json({ error: 'No autorizado' }, 401);

  const sin = (await obtenerNotas()).filter(n => n.origen === 'servidor' && !n.analisis.categoria);
  const lote = sin.slice(0, 25);
  if (!lote.length) return json({ success: true, categorizadas: 0, pendientes: 0 });

  try {
    const r = await pedirJSON([
      { role: 'system', content: `Classify each story into exactly one category from this list: ${CATEGORIAS.join(', ')} (politica = government, elections, laws; sociedad = communities, security, health, education, everyday life; economia = money, business, prices, jobs; ciencia = science, environment, discoveries; tecnologia = technology, internet, AI; cultura = museums, art, history, books, heritage pieces; espectaculos = music, festivals, film, TV, celebrities, pop culture; deportes = sports). Return a JSON object {categorias: {id: categoria}} with every id.` },
      { role: 'user', content: lote.map(n => `${n.id}: ${n.tema_principal ?? ''}. ${String(n.resumen ?? '').slice(0, 300)}`).join('\n') },
    ], plazo());
    const mapa: Record<string, unknown> = r.categorias ?? r;
    let hechas = 0;
    for (const n of lote) {
      const categoria = normalizarCategoria(mapa[n.id]);
      if (!categoria) continue;
      const error = await actualizarAnalisis(n.id, { ...n.analisis, categoria });
      if (!error) hechas++;
    }
    return json({ success: true, categorizadas: hechas, pendientes: sin.length - hechas });
  } catch (error: any) {
    return json({ error: error.message }, 500);
  }
};
