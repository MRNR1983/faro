import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { loadTodasLasNotas, loadNota } from './data';
import type { Eco } from './fuentes';
import type { Traduccion, EnlaceHistoria } from './historias';

export type IdeaNota = {
  enunciado?: string;
  idea_es?: string;
  estado_evidencia?: string;
  explicacion?: string;
  cotejo_resumen?: string;
  fuentes?: string[];
  fuentes_links?: string[];
  confianza?: number;
  revisar?: boolean;
  tipo?: 'hecho' | 'opinion' | 'acusacion' | 'prediccion';
  matiz?: string;
  fuente_interesada?: boolean;
  falta?: { dato: string; fuente: string }[];
  porque?: string;
};

export type TipoEntidad = 'persona' | 'institucion' | 'experto';
export type Entidad = { nombre: string; tipo: TipoEntidad };
export type MarcaLenguaje = { cita: string; razon: string };
export type Faltante = { dato: string; fuente: string };

export type Nivel = 'bajo' | 'medio' | 'alto';
export type Cita = { quien: string; cita: string; confirmada_en: string[] };
export type CambioTexto = { similitud: number; agregadas: string[]; quitadas: string[] };
export type Memoria = { texto_huella?: string; copia?: { url: string; fecha: string }; palabras?: number };

import type { Categoria } from './categorias';

export type Analisis = {
  categoria?: Categoria;
  entidades?: Entidad[];
  lenguaje?: { nivel: Nivel; marcas: MarcaLenguaje[]; titular?: { texto: string; nivel: Nivel } };
  faltante?: Faltante[];
  eco?: Eco;
  citas?: Cita[];
  memoria?: Memoria;
  agencias_nota?: string[];
  previas?: { afirmacion: string; texto: string; revisor: string; calificacion: string; url: string; fecha?: string }[];
  traduccion?: Traduccion;
  historia?: EnlaceHistoria;
  entidades_evidencia?: Entidad[];
  resumen_original?: string;
  motor?: number;
};

export type Version = {
  fecha: string;
  huella: string;
  resumen: string;
  ideas: { enunciado: string; estado_evidencia: string; fuentes: string[] }[];
  texto_huella?: string;
  copia?: string;
  texto?: string;
  titular?: string;
  cambio?: CambioTexto;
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
  analisis: Analisis;
  versiones: Version[];
  origen: 'servidor' | 'archivo';
};

let client: SupabaseClient | null | undefined;

export function urlSupabase(): string {
  let u = String(import.meta.env.SUPABASE_URL ?? '').trim().replace(/^["']|["']$/g, '');
  if (u && !/^https?:\/\//.test(u)) u = 'https://' + u;
  return u.replace(/^http:\/\//, 'https://').replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
}

export function supabaseServer(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = urlSupabase();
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

export function slugify(texto: string): string {
  return String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}

export function normalizarEntidades(raw: unknown): Entidad[] {
  if (!Array.isArray(raw)) return [];
  const tipos: TipoEntidad[] = ['persona', 'institucion', 'experto'];
  const vistos = new Set<string>();
  const out: Entidad[] = [];
  for (const e of raw) {
    const nombre = String(typeof e === 'string' ? e : e?.nombre ?? e?.name ?? '').trim();
    if (!nombre) continue;
    const t = String(typeof e === 'string' ? '' : e?.tipo ?? e?.type ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const tipo: TipoEntidad = tipos.find(x => t.startsWith(x.slice(0, 5))) ?? (/(instit|organ|empresa|gobierno|partido|banco|ministerio)/.test(t) ? 'institucion' : /(exper|analis|academ|econom|especial)/.test(t) ? 'experto' : 'persona');
    const clave = slugify(nombre);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    out.push({ nombre, tipo });
  }
  return out;
}

export function normalizar(raw: any, origen: NotaFaro['origen']): NotaFaro {
  const resumen = typeof raw.resumen === 'string' ? raw.resumen : raw.resumen?.es ?? '';
  const ideas = Array.isArray(raw.ideas) ? raw.ideas : [];
  const analisis: Analisis = raw.analisis && typeof raw.analisis === 'object' ? raw.analisis : {};
  if (!analisis.entidades?.length && Array.isArray(raw.figuras)) analisis.entidades = normalizarEntidades(raw.figuras);
  return {
    id: String(raw.id),
    url: raw.url ?? '',
    fecha: raw.fecha ?? new Date(0).toISOString(),
    resumen,
    tema_principal: raw.tema_principal ?? undefined,
    figuras: Array.isArray(raw.figuras) ? raw.figuras.map((f: any) => typeof f === 'string' ? f : f?.nombre).filter(Boolean) : [],
    ideas: ideas.map((i: any) => ({
      ...i,
      enunciado: i.enunciado ?? i.idea_es ?? '',
      explicacion: i.explicacion ?? i.cotejo_resumen ?? '',
      fuentes: i.fuentes ?? i.fuentes_links ?? [],
    })),
    monopolio: Boolean(raw.monopolio),
    idioma: raw.idioma ?? raw.language ?? undefined,
    analisis,
    versiones: Array.isArray(raw.versiones) ? raw.versiones.map(({ texto: _t, ...v }: any) => v) : [],
    origen,
  };
}

export async function obtenerNotas(): Promise<NotaFaro[]> {
  const porId = new Map<string, NotaFaro>();
  for (const n of loadTodasLasNotas()) porId.set(n.id, normalizar(n, 'archivo'));
  const sb = supabaseServer();
  if (sb) {
    const { data, error } = await sb.from('notas').select('*').order('fecha', { ascending: false }).limit(500);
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

export async function obtenerVersionesCompletas(id: string): Promise<Version[]> {
  const sb = supabaseServer();
  if (!sb) return [];
  const { data, error } = await sb.from('notas').select('versiones').eq('id', id).maybeSingle();
  if (error) console.error('[faro] Supabase versiones:', error.message);
  return Array.isArray(data?.versiones) ? data.versiones : [];
}

export async function guardarNota(nota: Record<string, unknown>): Promise<string | null> {
  const sb = supabaseServer();
  if (!sb) return 'supabase_no_configurado';
  const { idioma, origen, ...resto } = nota as any;
  const fila = idioma ? { ...resto, language: idioma } : resto;
  const intentos = [
    fila,
    (({ analisis, versiones, ...r }) => r)(fila),
    (({ id, url, fecha, resumen, tema_principal, ideas }) => ({ id, url, fecha, resumen, tema_principal, ideas }))(fila),
  ];
  const errores: string[] = [];
  for (const intento of intentos) {
    const { error } = await sb.from('notas').upsert([intento]);
    if (!error) {
      if (errores.length) console.error('[faro] Guardado parcial, faltan columnas:', errores.join(' | '));
      return null;
    }
    errores.push(error.message);
  }
  return errores.join(' | ');
}

export async function actualizarAnalisis(id: string, analisis: Analisis): Promise<string | null> {
  const sb = supabaseServer();
  if (!sb) return 'supabase_no_configurado';
  const { error } = await sb.from('notas').update({ analisis }).eq('id', id);
  return error ? error.message : null;
}

export type ResumenEntidad = Entidad & { slug: string; notas: number };

export function agruparEntidades(notas: NotaFaro[]): ResumenEntidad[] {
  const mapa = new Map<string, ResumenEntidad>();
  for (const n of notas) for (const e of n.analisis.entidades ?? []) {
    const slug = slugify(e.nombre);
    if (!slug) continue;
    const previa = mapa.get(slug);
    if (previa) previa.notas += 1;
    else mapa.set(slug, { ...e, slug, notas: 1 });
  }
  return [...mapa.values()].sort((a, b) => b.notas - a.notas || a.nombre.localeCompare(b.nombre));
}
