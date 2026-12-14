import { pedirJSON } from './ia';
import { parecido } from './parecido';
import { slugify, type NotaFaro, type Entidad } from './notas';

export const IDIOMAS = ['es', 'en', 'pt'] as const;
export type Idioma = typeof IDIOMAS[number];
export type Tri = Record<Idioma, string>;
export type EstadoCambio = 'inicio' | 'avanza' | 'confirma' | 'contradice' | 'relacionada';
export type Traduccion = { tema: Tri; resumen: Tri };
export type EnlaceHistoria = { id: string; anterior?: string; estado: EstadoCambio; cambio?: Tri; fecha: string };

export type NotaParaHistoria = {
  id: string;
  fecha: string;
  tema?: string;
  resumen: string;
  idioma?: string;
  entidades: Entidad[];
};

const DIAS_VENTANA = 60;

const tri = (x: any, respaldo = ''): Tri => {
  const o = x && typeof x === 'object' ? x : {};
  const base = String(o.es ?? o.en ?? o.pt ?? respaldo ?? '').trim();
  return { es: String(o.es ?? base).trim(), en: String(o.en ?? base).trim(), pt: String(o.pt ?? base).trim() };
};

export function puntajeRelacion(a: NotaParaHistoria, b: NotaFaro): number {
  const ea = new Set(a.entidades.map(e => slugify(e.nombre)).filter(Boolean));
  const eb = (b.analisis.entidades ?? []).map(e => slugify(e.nombre)).filter(Boolean);
  const comunes = eb.filter(s => ea.has(s)).length;
  const temaB = [b.tema_principal ?? '', ...IDIOMAS.map(l => b.analisis.traduccion?.tema?.[l] ?? '')];
  const tema = Math.max(...temaB.map(x => parecido(a.tema ?? '', x)));
  return comunes + tema * 2;
}

export function candidatas(nueva: NotaParaHistoria, otras: NotaFaro[], max = 8): NotaFaro[] {
  const t = Date.parse(nueva.fecha);
  return otras
    .filter(o => o.id !== nueva.id && Date.parse(o.fecha) <= t && t - Date.parse(o.fecha) <= DIAS_VENTANA * 86400000)
    .map(o => ({ o, p: puntajeRelacion(nueva, o) }))
    .filter(x => x.p >= 1)
    .sort((a, b) => b.p - a.p || b.o.fecha.localeCompare(a.o.fecha))
    .slice(0, max)
    .map(x => x.o);
}

export async function enlazarHistoria(nueva: NotaParaHistoria, otras: NotaFaro[]): Promise<{ traduccion: Traduccion; historia: EnlaceHistoria }> {
  const lista = candidatas(nueva, otras);
  const resumenCand = lista.map(o => ({ id: o.id, fecha: o.fecha.slice(0, 16), tema: o.tema_principal ?? '', resumen: (o.analisis.traduccion?.resumen?.es || o.resumen).slice(0, 500) }));
  const r = await pedirJSON([
    { role: 'system', content: `You are a news editor who links coverage of the same news story across languages. Return a JSON object with exactly these untranslated keys:
traduccion: {tema: {es, en, pt}, resumen: {es, en, pt}}: the NEW note's topic and summary faithfully translated into Spanish (es), English (en) and Portuguese (pt). Keep names and numbers exact; do not add information.
misma_historia: the id of the candidate note that covers the SAME ongoing news story as the new note (same event or its direct continuation), choosing the most recent one if several do; an empty string if none does. Sharing a person or a general theme is NOT enough.
estado: exactly one of avanza, confirma, contradice, relacionada. avanza = the new note adds developments; confirma = it repeats and confirms what was known; contradice = it contradicts something the earlier note said; relacionada = linked but a different event. Use relacionada only together with a non-empty misma_historia when the link is weak.
cambio: {es, en, pt}: if misma_historia is not empty, one or two short sentences per language saying what changed from that note to the new one (what is new, what was confirmed, what is contradicted). If misma_historia is empty, empty strings.` },
    { role: 'user', content: `NUEVA NOTA (${nueva.idioma ?? '?'}, ${nueva.fecha.slice(0, 16)}):\nTema: ${nueva.tema ?? ''}\nResumen: ${nueva.resumen}\n\nCANDIDATAS:\n${resumenCand.length ? JSON.stringify(resumenCand) : '[]'}` },
  ]);
  const traduccion: Traduccion = { tema: tri(r.traduccion?.tema, nueva.tema), resumen: tri(r.traduccion?.resumen, nueva.resumen) };
  if (nueva.idioma && (IDIOMAS as readonly string[]).includes(nueva.idioma)) {
    const l = nueva.idioma as Idioma;
    if (nueva.tema) traduccion.tema[l] = nueva.tema;
    traduccion.resumen[l] = nueva.resumen;
  }
  const elegida = lista.find(o => o.id === String(r.misma_historia ?? '').trim());
  const estados: EstadoCambio[] = ['avanza', 'confirma', 'contradice', 'relacionada'];
  if (!elegida) return { traduccion, historia: { id: nueva.id, estado: 'inicio', fecha: nueva.fecha } };
  const estado = estados.includes(r.estado) ? r.estado : 'avanza';
  const cambio = tri(r.cambio);
  return {
    traduccion,
    historia: { id: elegida.analisis.historia?.id ?? elegida.id, anterior: elegida.id, estado, ...(cambio.es || cambio.en || cambio.pt ? { cambio } : {}), fecha: nueva.fecha },
  };
}

export type Historia = { id: string; notas: NotaFaro[]; idiomas: string[]; inicio: string; ultima: string };

export function idiomaNota(n: NotaFaro): string {
  return (n.idioma ?? '').slice(0, 2).toLowerCase() || 'es';
}

export function agruparHistorias(notas: NotaFaro[]): Historia[] {
  const mapa = new Map<string, NotaFaro[]>();
  for (const n of notas) {
    const id = n.analisis.historia?.id ?? n.id;
    if (!mapa.has(id)) mapa.set(id, []);
    mapa.get(id)!.push(n);
  }
  return [...mapa.entries()].map(([id, ns]) => {
    const orden = [...ns].sort((a, b) => a.fecha.localeCompare(b.fecha));
    return { id, notas: orden, idiomas: [...new Set(orden.map(idiomaNota))], inicio: orden[0].fecha, ultima: orden[orden.length - 1].fecha };
  }).sort((a, b) => b.notas.length - a.notas.length || b.ultima.localeCompare(a.ultima));
}

export function historiaDe(nota: NotaFaro, notas: NotaFaro[]): Historia | null {
  const id = nota.analisis.historia?.id ?? nota.id;
  return agruparHistorias(notas.filter(n => (n.analisis.historia?.id ?? n.id) === id))[0] ?? null;
}

export function enIdioma(t: Tri | undefined, lang: string, respaldo: string): string {
  return (t && (t as any)[lang]) || respaldo;
}
