import { ui, defaultLang, type Lang, type UIKey } from './ui';

export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split('/');
  if (first in ui) return first as Lang;
  return defaultLang;
}

export function useTranslations(lang: Lang) {
  return function t(key: UIKey): string {
    return (ui[lang] as Record<UIKey, string>)[key]
      ?? (ui[defaultLang] as Record<UIKey, string>)[key];
  };
}

export function getLanguageDirective(lang: Lang): string {
  return (ui[lang] as Record<UIKey, string>)['ai.languageDirective'];
}
