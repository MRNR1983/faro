import type { NotaFaro } from './notas';

export type ClaveSello = 'falta' | 'eco' | 'interesada' | 'titular' | 'versiones' | 'historia';

export type Sello = { clave: ClaveSello; numero?: string; destino: string; total?: number; origenes?: number };

export const ORDEN_SELLOS: ClaveSello[] = ['falta', 'eco', 'interesada', 'titular', 'versiones', 'historia'];

export const ICONOS: Record<ClaveSello, string> = {
  falta: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><path d="M12 17h.01"/>',
  eco: '<circle cx="5" cy="12" r="1.6"/><path d="M9 8.5a5 5 0 0 1 0 7"/><path d="M12.5 5.5a9.5 9.5 0 0 1 0 13"/><path d="M16 2.5a14 14 0 0 1 0 19"/>',
  interesada: '<path d="M3.5 12.5V4h8.5l9 9-8.5 8.5z"/><circle cx="8" cy="8.5" r="1.3"/>',
  titular: '<path d="M4 5v14M12 5v14M4 12h8"/><path d="M16 9l3.5 3-3.5 3"/>',
  versiones: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  historia: '<circle cx="5" cy="13" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="19" cy="13" r="2"/><path d="M6.5 11.5l4-4M13.5 7.5l4 4"/>'
};

export function calcularSellos(nota: NotaFaro, locale: string): Sello[] {
  const a = nota.analisis ?? {};
  const s: Sello[] = [];
  const faltan = nota.ideas.reduce((n, i) => n + (i.falta?.length ?? 0), 0) + (a.faltante?.length ?? 0);
  if (faltan) s.push({ clave: 'falta', numero: String(faltan), destino: '#afirmaciones' });
  if (a.eco && a.eco.total > a.eco.independientes && a.eco.independientes > 0) s.push({ clave: 'eco', numero: `${a.eco.total}→${a.eco.independientes}`, destino: '#eco', total: a.eco.total, origenes: a.eco.independientes });
  const interesadas = nota.ideas.filter(i => i.fuente_interesada).length;
  if (interesadas) s.push({ clave: 'interesada', numero: String(interesadas), destino: '#afirmaciones' });
  const titulares = new Set(nota.versiones.map(v => v.titular?.trim()).filter(Boolean));
  if (titulares.size > 1) s.push({ clave: 'titular', numero: String(titulares.size - 1), destino: '#linea' });
  if (nota.versiones.length > 1) s.push({ clave: 'versiones', numero: String(nota.versiones.length), destino: '#linea' });
  if (a.historia?.id) s.push({ clave: 'historia', destino: `/${locale}/historia/${a.historia.id}` });
  return s.sort((x, y) => ORDEN_SELLOS.indexOf(x.clave) - ORDEN_SELLOS.indexOf(y.clave));
}

export function selloSVG(clave: ClaveSello, tam: number, color: string, ancho = 1.1): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[clave]}</svg>`;
}

export function visibles<T>(lista: T[], max = 5): { mostrar: T[]; resto: number } {
  return lista.length <= max ? { mostrar: lista, resto: 0 } : { mostrar: lista.slice(0, max - 1), resto: lista.length - (max - 1) };
}

export function numeroSello(s: Sello, t: (k: string, v?: Record<string, string | number>) => string): string {
  if (s.clave === 'eco' && s.total != null && s.origenes != null) return t(s.origenes === 1 ? 'sello.eco.n1' : 'sello.eco.nN', { t: s.total, i: s.origenes });
  return s.numero ?? '';
}
