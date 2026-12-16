export function origenPublico(request: Request, url: URL): string {
  const fijo = String(import.meta.env?.PUBLIC_SITE_URL ?? '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/\S+$/.test(fijo)) return fijo;
  const host = (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '').split(',')[0].trim();
  const proto = (request.headers.get('x-forwarded-proto') ?? 'https').split(',')[0].trim();
  if (host && !/^(localhost|127\.|\[::1\])/i.test(host)) return `${proto}://${host}`;
  return url.origin;
}
