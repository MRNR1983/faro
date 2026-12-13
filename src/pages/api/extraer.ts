import type { APIRoute } from 'astro';
import { extraerNota, ErrorFaro } from '../../lib/analisis';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const data = await extraerNota(await request.json());
    return new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: error instanceof ErrorFaro ? error.status : 500, headers: { 'Content-Type': 'application/json' } });
  }
};
