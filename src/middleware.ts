import { defineMiddleware } from 'astro:middleware';
import { defaultLang, locales, type Lang } from './i18n/ui';
import { isLang } from './i18n/utils';

const COOKIE = 'faro_locale';
const UN_ANIO = 60 * 60 * 24 * 365;
const SIN_IDIOMA = ['/api/', '/og/', '/_astro/', '/_image', '/_server-islands/'];

function desdeEncabezado(header: string | null): Lang {
  if (!header) return defaultLang;
  const opciones = header.split(',').map(parte => {
    const [tag, ...params] = parte.trim().split(';');
    const q = params.find(p => p.trim().startsWith('q='));
    return { code: tag.split('-')[0].toLowerCase(), q: q ? parseFloat(q.split('=')[1]) : 1 };
  }).filter(o => (locales as string[]).includes(o.code)).sort((a, b) => b.q - a.q);
  return (opciones[0]?.code as Lang) ?? defaultLang;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, cookies, request } = context;
  const path = url.pathname;

  if (SIN_IDIOMA.some(p => path.startsWith(p)) || /\.[a-z0-9]+$/i.test(path)) return next();

  const primero = path.split('/')[1];
  if (isLang(primero)) {
    if (cookies.get(COOKIE)?.value !== primero) {
      cookies.set(COOKIE, primero, { path: '/', maxAge: UN_ANIO, sameSite: 'lax', secure: url.protocol === 'https:' });
    }
    const respuesta = await next();
    if (respuesta.status === 404 && !path.endsWith('/404') && !respuesta.headers.get('content-type')?.includes('text/html')) return context.rewrite(`/${primero}/404`);
    return respuesta;
  }

  const guardado = cookies.get(COOKIE)?.value;
  const lang: Lang = isLang(guardado) ? guardado : desdeEncabezado(request.headers.get('accept-language'));
  const destino = `/${lang}${path === '/' ? '/' : path}${url.search}`;
  return context.redirect(destino, 302);
});
