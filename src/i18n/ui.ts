export const languages = {
  es: 'Español',
  en: 'English',
  pt: 'Português',
};

export const defaultLang = 'es';
export type Lang = keyof typeof languages;

export const ui: Record<Lang, Record<string, string>> = {
  es: {
    'nav.home': 'Inicio', 'nav.notes': 'Notas', 'nav.entities': 'Entidades',
    'lang.switch': 'Cambiar idioma', 'note.updated': 'Última actualización',
    'note.checkSources': 'Verificar fuentes', 'ai.generating': 'Generando nota...',
    'ai.languageDirective': 'Responde en español.',
    'card.timeline': 'Línea de Tiempo',
    'qr.text': 'La información cambia cada segundo. Entra para ver si sigue vigente.',
    'qr.aria': 'Escanea el código QR para ver la nota actualizada',
  },
  en: {
    'nav.home': 'Home', 'nav.notes': 'Notes', 'nav.entities': 'Entities',
    'lang.switch': 'Switch language', 'note.updated': 'Last updated',
    'note.checkSources': 'Check sources', 'ai.generating': 'Generating note...',
    'ai.languageDirective': 'Respond in English.',
    'card.timeline': 'Línea de Tiempo',
    'card.timeline': 'Timeline',
    'qr.text': "Information changes every second. Enter to see if it's still valid.",
    'qr.aria': 'Scan the QR code to see the updated note',
  },
  pt: {
    'nav.home': 'Início', 'nav.notes': 'Notas', 'nav.entities': 'Entidades',
    'lang.switch': 'Mudar idioma', 'note.updated': 'Última atualização',
    'note.checkSources': 'Verificar fontes', 'ai.generating': 'Gerando nota...',
    'ai.languageDirective': 'Responda em português.',
    'card.timeline': 'Línea de Tiempo',
    'card.timeline': 'Linha do Tempo',
    'qr.text': 'A informação muda a cada segundo. Entre para ver se ainda é válida.',
    'qr.aria': 'Escaneie o código QR para ver a nota atualizada',
  },
};

export type UIKey = keyof typeof ui.es;
