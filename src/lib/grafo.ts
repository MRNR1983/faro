import type { NotaFaro } from './notas';
import { puntosDeNota } from './espacio';
import { calcularSellos, type ClaveSello } from './sellos';
import { enIdioma, idiomaNota } from './historias';
import { dominioDe } from './fuentes';

export type NodoGrafo = {
  id: string;
  t: string;
  f: number;
  c: number;
  s: number;
  ind: number;
  fecha: string;
  v: [number, number, number, string][];
  sellos: ClaveSello[];
  h: string;
  p: string[];
  d: string;
  i: string;
};

export function datosGrafo(notas: NotaFaro[], lang: string): NodoGrafo[] {
  return notas.filter(n => n.ideas.length).map(n => {
    const pts = puntosDeNota(n);
    const ult = pts[pts.length - 1];
    const titulo = enIdioma(n.analisis.traduccion?.tema, lang, n.tema_principal || n.resumen || n.ideas[0]?.enunciado || n.id);
    return {
      id: n.id,
      t: titulo.length > 90 ? titulo.slice(0, 87).trimEnd() + '…' : titulo,
      f: ult.f, c: ult.c, s: ult.s,
      ind: Math.max(1, n.analisis.eco?.independientes ?? 1),
      fecha: n.versiones[0]?.fecha ?? n.fecha,
      v: pts.map(p => [p.f, p.c, p.s, p.fecha ?? n.fecha] as [number, number, number, string]),
      sellos: calcularSellos(n, lang).map(s => s.clave),
      h: n.analisis.historia?.id ?? '',
      p: (n.analisis.entidades ?? []).filter(e => e.tipo !== 'institucion').map(e => e.nombre).slice(0, 4),
      d: dominioDe(n.url) || '',
      i: idiomaNota(n),
    };
  });
}

export { semilla, direccion } from './grafo-geo';

export type AfirmacionRed = { t: string; e: 'favor' | 'contra' | 'sin'; q: string; fu: string[]; fa: string[] };
export type NotaRed = { id: string; t: string; h: string; he: string; f: string; p: string[]; a: AfirmacionRed[] };
export type HistoriaRed = { id: string; t: string; n: string[] };

export function datosRed(notas: NotaFaro[], lang: string): { notas: NotaRed[]; historias: HistoriaRed[] } {
  const estado = (s?: string): AfirmacionRed['e'] => s?.includes('EN CONTRA') ? 'contra' : s?.includes('A FAVOR') ? 'favor' : 'sin';
  const lista: NotaRed[] = notas.filter(n => n.ideas.length).map(n => {
    const titulo = enIdioma(n.analisis.traduccion?.tema, lang, n.tema_principal || n.resumen || n.id);
    return {
      id: n.id,
      t: titulo.length > 150 ? titulo.slice(0, 147).trimEnd() + '…' : titulo,
      h: n.analisis.historia?.id ?? '',
      he: n.analisis.historia?.estado ?? '',
      f: n.versiones[0]?.fecha ?? n.fecha,
      p: (n.analisis.entidades ?? []).filter(e => e.tipo !== 'institucion').map(e => e.nombre).slice(0, 4),
      a: n.ideas.map(i => {
        const txt = String(i.enunciado ?? i.idea_es ?? '');
        return {
          t: txt.length > 220 ? txt.slice(0, 217).trimEnd() + '…' : txt,
          e: estado(i.estado_evidencia),
          q: String(i.porque ?? '').slice(0, 120),
          fu: [...new Set((i.fuentes ?? []).filter(u => /^https?:/.test(u)))].slice(0, 6),
          fa: (i.falta ?? []).map(f => String(f.dato).slice(0, 120)).slice(0, 3),
        };
      }),
    };
  });
  const grupos = new Map<string, NotaRed[]>();
  for (const n of lista) if (n.h) { if (!grupos.has(n.h)) grupos.set(n.h, []); grupos.get(n.h)!.push(n); }
  const historias = [...grupos.entries()].filter(([, ns]) => ns.length > 1).map(([id, ns]) => { const o = [...ns].sort((a, b) => a.f.localeCompare(b.f)); return { id, t: o[o.length - 1].t, n: o.map(x => x.id) }; });
  return { notas: lista, historias };
}
