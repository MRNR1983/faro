import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { loadTodasLasNotas, loadNota } from './data';

export type IdeaNota = {
  enunciado?: string;
  idea_es?: string;
  estado_evidencia?: string;
  explicacion?: string;
  cotejo_resumen?: string;
  fuentes?: string[];
  fuentes_links?: string[];
};

export type NotaFaro = {
  id: string;
  url: string;
  fecha: string;
  resumen: string;
  tema_principal?: string;
  figuras?: string[];
  ideas: IdeaNota[];
  monopolio?: boolean;
  idioma?: string;
  origen: 'servidor' | 'archivo';
};

let client: SupabaseClient | null | undefined;

export function supabaseServer(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = String(import.meta.env.SUPABASE_URL ?? '').trim();
  const key = String(import.meta.env.SUPABASE_SERVICE_ROLE_KEY || import.meta.env.SUPABASE_ANON_KEY || '').trim();
  client = null;
  if (!/^https:\/\/\S+$/.test(url) || !key || key.startsWith('[')) {
    if (url || key) console.error('[faro] Supabase mal configurado: revisa SUPABASE_URL y las llaves.');
    return client;
  }
  try {
    client = createClient(url, key, { auth: { persistSession: false } });
  } catch (e: any) {
    console.error('[faro] Supabase:', e.message);
  }
  return client;
}

function normalizar(raw: any, origen: NotaFaro['origen']): NotaFaro {
  const resumen = typeof raw.resumen === 'string' ? raw.resumen : raw.resumen?.es ?? '';
  const ideas = Array.isArray(raw.ideas) ? raw.ideas : [];
  return {
    id: String(raw.id),
    url: raw.url ?? '',
    fecha: raw.fecha ?? new Date(0).toISOString(),
    resumen,
    tema_principal: raw.tema_principal ?? undefined,
    figuras: Array.isArray(raw.figuras) ? raw.figuras : [],
    ideas: ideas.map((i: any) => ({
      ...i,
      enunciado: i.enunciado ?? i.idea_es ?? '',
      explicacion: i.explicacion ?? i.cotejo_resumen ?? '',
      fuentes: i.fuentes ?? i.fuentes_links ?? [],
    })),
    monopolio: Boolean(raw.monopolio),
    idioma: raw.idioma ?? raw.language ?? undefined,
    origen,
  };
}

export async function obtenerNotas(): Promise<NotaFaro[]> {
  const porId = new Map<string, NotaFaro>();
  for (const n of loadTodasLasNotas()) porId.set(n.id, normalizar(n, 'archivo'));
  const sb = supabaseServer();
  if (sb) {
    const { data, error } = await sb.from('notas').select('*').order('fecha', { ascending: false }).limit(200);
    if (error) console.error('[faro] Supabase select:', error.message);
    for (const n of data ?? []) porId.set(String(n.id), normalizar(n, 'servidor'));
  }
  return [...porId.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function obtenerNota(id: string): Promise<NotaFaro | null> {
  const sb = supabaseServer();
  if (sb) {
    const { data, error } = await sb.from('notas').select('*').eq('id', id).maybeSingle();
    if (error) console.error('[faro] Supabase nota:', error.message);
    if (data) return normalizar(data, 'servidor');
  }
  const archivo = loadNota(id);
  return archivo ? normalizar(archivo, 'archivo') : null;
}

export async function guardarNota(nota: Record<string, unknown>): Promise<string | null> {
  const sb = supabaseServer();
  if (!sb) return 'supabase_no_configurado';
  const { idioma, ...resto } = nota as any;
  const fila = idioma ? { ...resto, language: idioma } : resto;
  const { error } = await sb.from('notas').upsert([fila]);
  if (!error) return null;
  const { ideas, resumen, url, fecha, id, tema_principal } = fila;
  const minimo = await sb.from('notas').upsert([{ id, url, fecha, resumen, tema_principal, ideas }]);
  return minimo.error ? `${error.message} | ${minimo.error.message}` : null;
}
