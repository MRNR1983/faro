const palabras = (s: string) => new Set(String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 3));

export function parecido(a: string, b: string): number {
  const x = palabras(a), y = palabras(b);
  if (!x.size || !y.size) return 0;
  let c = 0;
  x.forEach(w => { if (y.has(w)) c++; });
  return (2 * c) / (x.size + y.size);
}
