import { ui, defaultLang, locales, dateLocale, type Lang, type UIKey } from './ui';
import { MARCA } from '../lib/marca';

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (locales as string[]).includes(value);
}

export function getLangFromUrl(url: URL): Lang {
  const first = url.pathname.split('/')[1];
  return isLang(first) ? first : defaultLang;
}

export function useTranslations(lang: Lang) {
  return function t(key: UIKey, vars?: Record<string, string | number>): string {
    let text = ui[lang][key] ?? ui[defaultLang][key];
    if (text === undefined) { console.error(`[faro] falta traduccion: ${String(key)}`); text = String(key); }
    text = text.split('{marca}').join(MARCA);
    if (vars) for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, String(v));
    return text;
  };
}

export function localePath(lang: Lang, path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return clean === '/' ? `/${lang}/` : `/${lang}${clean}`;
}

export function stripLocale(pathname: string): string {
  const parts = pathname.split('/');
  if (isLang(parts[1])) return '/' + parts.slice(2).join('/');
  return pathname;
}

export function clientDict(lang: Lang, keys: UIKey[]): Record<string, string> {
  const t = useTranslations(lang);
  return Object.fromEntries(keys.map(k => [k, t(k)]));
}

export function fechaHumana(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const t = useTranslations(lang);
  const abs = d.toLocaleDateString(dateLocale[lang], { day: '2-digit', month: 'short', year: 'numeric' });
  const dias = Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));
  const rel = dias < 60 ? t('date.ago.days', { n: dias }) : dias < 730 ? t('date.ago.months', { n: Math.floor(dias / 30) }) : t('date.ago.years', { n: Math.floor(dias / 365) });
  return `${abs} · ${rel}`;
}

const languageDirective: Record<Lang, string> = {
  es: 'Responde en español.',
  en: 'Respond in English.',
  pt: 'Responda em português.',
};

export function getLanguageDirective(lang: Lang): string {
  return languageDirective[lang];
}
