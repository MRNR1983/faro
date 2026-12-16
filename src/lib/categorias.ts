export const CATEGORIAS = ['politica', 'sociedad', 'economia', 'ciencia', 'tecnologia', 'cultura', 'espectaculos', 'deportes'] as const;
export type Categoria = typeof CATEGORIAS[number];

export const normalizarCategoria = (v: unknown): Categoria | undefined => {
  const p = String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  return CATEGORIAS.find(c => p === c || p.startsWith(c)) ?? undefined;
};
