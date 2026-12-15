export type ClaveEstado = 'favor' | 'contra' | 'sin';
type IdeaTarjeta = { estado_evidencia?: string; enunciado?: string; explicacion?: string; fuentes?: string[] };

export function claveEstado(estado?: string): ClaveEstado {
  if (estado?.includes('EN CONTRA')) return 'contra';
  if (estado?.includes('A FAVOR')) return 'favor';
  return 'sin';
}

export function ordenarParaTarjeta<T extends IdeaTarjeta>(ideas: T[]): T[] {
  const peso: Record<ClaveEstado, number> = { contra: 0, favor: 1, sin: 2 };
  return ideas.map((i, k) => ({ i, k })).sort((a, b) => peso[claveEstado(a.i.estado_evidencia)] - peso[claveEstado(b.i.estado_evidencia)] || a.k - b.k).map(x => x.i);
}

export function porQue(explicacion: string, max = 140): string {
  const limpio = String(explicacion ?? '').replace(/\s+/g, ' ').trim();
  if (!limpio) return '';
  const primera = limpio.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? limpio;
  const corta = primera.length <= max ? primera : primera.slice(0, max).replace(/\s+\S*$/, '') + '…';
  return corta.replace(/\.$/, '');
}

export function dominios(urls: string[], max = 3): string[] {
  const out: string[] = [];
  for (const u of urls ?? []) {
    try {
      const d = new URL(u).hostname.replace(/^www\./, '');
      if (!out.includes(d)) out.push(d);
    } catch {}
    if (out.length === max) break;
  }
  return out;
}

export type GrupoTarjeta<T> = { k: ClaveEstado; mostradas: T[]; resto: number };

export function agruparParaTarjeta<T extends IdeaTarjeta>(ideas: T[], porEstado = 1, minimo = 3): GrupoTarjeta<T>[] {
  const base: ClaveEstado[] = ['contra', 'favor', 'sin'];
  const cuenta = (k: ClaveEstado) => ideas.filter(i => claveEstado(i.estado_evidencia) === k).length;
  const orden = base.slice().sort((a, b) => cuenta(b) - cuenta(a));
  const grupos = orden.map(k => ({ k, todas: ideas.filter(i => claveEstado(i.estado_evidencia) === k), n: 0 })).filter(g => g.todas.length);
  grupos.forEach(g => { g.n = Math.min(porEstado, g.todas.length); });
  let total = grupos.reduce((a, g) => a + g.n, 0);
  while (total < minimo && grupos.some(g => g.n < g.todas.length)) {
    for (const g of grupos) if (total < minimo && g.n < g.todas.length) { g.n++; total++; }
  }
  return grupos.map(g => ({ k: g.k, mostradas: g.todas.slice(0, g.n), resto: g.todas.length - g.n }));
}

export type TextosBalance = { empate: string; favor: string; contra: string; de: string; etqFavor: string; etqContra: string };

export function fraseBalance(c: { favor: number; contra: number; sin: number }, tx: TextosBalance): string {
  const total = c.favor + c.contra + c.sin;
  const n = c.favor - c.contra;
  if (n === 0) return `${tx.empate}: ${c.favor} ${tx.etqFavor}, ${c.contra} ${tx.etqContra}`;
  return `${(n > 0 ? tx.favor : tx.contra).replace('{n}', String(Math.abs(n)))} ${tx.de.replace('{t}', String(total))}`;
}
