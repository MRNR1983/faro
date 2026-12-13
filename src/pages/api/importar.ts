import type { APIRoute } from 'astro';
import { guardarNota } from '../../lib/notas';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!import.meta.env.DEV) return new Response(null, { status: 404 });
  const notas = await request.json();
  if (!Array.isArray(notas)) return new Response(JSON.stringify({ error: 'se_esperaba_lista' }), { status: 400 });
  const resultados = [];
  for (const n of notas) {
    if (!n?.id || !n?.url || !Array.isArray(n?.ideas)) { resultados.push({ id: n?.id, error: 'nota_incompleta' }); continue; }
    const id = String(n.id).replace(/^local-/, 'n-');
    const error = await guardarNota({ ...n, id });
    resultados.push({ id, error });
  }
  return new Response(JSON.stringify(resultados), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
