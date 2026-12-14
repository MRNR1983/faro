const ventanas = new Map<string, number[]>();

export function ipDe(request: Request, clientAddress?: string): string {
  return (request.headers.get('x-forwarded-for')?.split(',')[0] ?? request.headers.get('x-real-ip') ?? clientAddress ?? 'anon').trim();
}

export function limitar(clave: string, max: number, ventanaMs: number): { ok: boolean; reintentar: number } {
  const ahora = Date.now();
  const lista = (ventanas.get(clave) ?? []).filter(t => ahora - t < ventanaMs);
  if (lista.length >= max) {
    ventanas.set(clave, lista);
    return { ok: false, reintentar: Math.ceil((ventanaMs - (ahora - lista[0])) / 1000) };
  }
  lista.push(ahora);
  ventanas.set(clave, lista);
  if (ventanas.size > 5000) for (const [k, v] of ventanas) if (!v.some(t => ahora - t < ventanaMs)) ventanas.delete(k);
  return { ok: true, reintentar: 0 };
}

const PRIVADAS = [/^localhost$/i, /\.local$/i, /\.internal$/i, /^127\./, /^10\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./, /^0\./, /^\[?::1\]?$/, /^\[?f[cd][0-9a-f]{2}:/i, /^\[?fe80:/i];

export function urlPublica(valor: unknown): string | null {
  if (typeof valor !== 'string' || valor.length > 2048) return null;
  try {
    const u = new URL(valor.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.username || u.password) return null;
    if (PRIVADAS.some(r => r.test(u.hostname))) return null;
    if (!u.hostname.includes('.')) return null;
    return u.href;
  } catch { return null; }
}

export const respuestaJSON = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...extra } });
