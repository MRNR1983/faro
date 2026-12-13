import type { APIRoute } from 'astro';
import { verificarNota, ErrorFaro } from '../../lib/analisis';

export const prerender = false;

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request }) => {
  try {
    const r = await verificarNota(await request.json());
    return json({ success: true, ...r });
  } catch (error: any) {
    return json({ error: error.message }, error instanceof ErrorFaro ? error.status : 500);
  }
};
