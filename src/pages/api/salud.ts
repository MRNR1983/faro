import type { APIRoute } from 'astro';
import { supabaseServer, urlSupabase } from '../../lib/notas';

export const prerender = false;

const tipo = (k: string) => !k ? 'falta' : k.startsWith('[') ? 'marcador_invalido' : k.startsWith('sb_secret_') ? 'secreta' : k.startsWith('sb_publishable_') ? 'publica' : k.startsWith('eyJ') ? 'jwt' : 'formato_desconocido';

export const GET: APIRoute = async () => {
  const url = urlSupabase();
  const servicio = String(import.meta.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  const anon = String(import.meta.env.SUPABASE_ANON_KEY ?? '').trim();
  const sb = supabaseServer();
  let consulta: { ok: boolean; notas?: number; error?: string } = { ok: false, error: 'sin_cliente' };
  if (sb) {
    const { count, error } = await sb.from('notas').select('id', { count: 'exact', head: true });
    consulta = error ? { ok: false, error: error.message } : { ok: true, notas: count ?? 0 };
  }
  const datos = {
    fecha: new Date().toISOString(),
    supabase_url: { definida: Boolean(import.meta.env.SUPABASE_URL), valida: /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) },
    llave_servicio: tipo(servicio),
    llave_anonima: tipo(anon),
    consulta,
    tavily: Boolean(import.meta.env.TAVILY_API_KEY),
    deepseek: Boolean(import.meta.env.DEEPSEEK_API_KEY),
    google_fact_check: Boolean(import.meta.env.GOOGLE_FACT_CHECK_API_KEY),
    cron: Boolean(import.meta.env.CRON_SECRET),
  };
  return new Response(JSON.stringify(datos, null, 2), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
};
