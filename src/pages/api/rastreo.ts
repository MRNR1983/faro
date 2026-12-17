import type { APIRoute } from 'astro';
import { extraerNota, verificarNota, MOTOR } from '../../lib/analisis';
import type { EntradaVerificar } from '../../lib/analisis';
import { obtenerNotas } from '../../lib/notas';

export const prerender = false;

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const DIA = 24 * 60 * 60 * 1000;

export const GET: APIRoute = async ({ request, url }) => {
  const secreto = String(import.meta.env.CRON_SECRET ?? '').trim();
  const permitido = secreto ? request.headers.get('authorization') === `Bearer ${secreto}` : import.meta.env.DEV;
  if (!permitido) return json({ error: 'No autorizado' }, 401);

  const pendientes = url.searchParams.get('pendientes') === '1';
  const saltar = new Set((url.searchParams.get('saltar') ?? '').split(',').filter(Boolean));
  const ultima = (n: Awaited<ReturnType<typeof obtenerNotas>>[number]) => n.versiones.at(-1)?.fecha ?? n.fecha;
  const candidatas = (await obtenerNotas())
    .filter(n => n.origen === 'servidor' && /^https?:\/\//.test(n.url) && !saltar.has(n.id))
    .filter(n => (n.analisis.motor ?? 1) < MOTOR || (pendientes ? !n.analisis.memoria?.texto_huella : Date.now() - new Date(ultima(n)).getTime() > DIA))
    .sort((a, b) => Number((a.analisis.motor ?? 1) >= MOTOR) - Number((b.analisis.motor ?? 1) >= MOTOR) || ultima(a).localeCompare(ultima(b)));
  const nota = candidatas[0];
  if (!nota) return json({ success: true, revisada: null, pendientes: 0 });

  try {
    const extraida = await extraerNota({ url: nota.url });
    const r = await verificarNota({ ...(extraida as Omit<EntradaVerificar, 'url'>), url: nota.url });
    const v = r.data.versiones.at(-1);
    return json({ success: true, revisada: nota.id, guardado: r.guardado, version: r.data.versiones.length, cambio_texto: v?.cambio ?? null, pendientes: candidatas.length - 1 });
  } catch (error: any) {
    return json({ error: error.message, nota: nota.id }, 500);
  }
};
