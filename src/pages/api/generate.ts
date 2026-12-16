import type { APIRoute } from 'astro';
import { createClient } from '@supabase/supabase-js';
import { getLanguageDirective } from '../../i18n/utils';
import { type Lang } from '../../i18n/ui';
import { pedirConLimite } from '../../lib/red';

const SUPPORTED: Lang[] = ['es', 'en', 'pt'];

const supabase = createClient(
  import.meta.env.SUPABASE_URL,
  import.meta.env.SUPABASE_SERVICE_ROLE_KEY
);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

interface Payload {
  action: 'create' | 'update';
  locale: string;
  id?: string;
  topic?: string;
}

export const POST: APIRoute = async ({ request }) => {
  if (!import.meta.env.DEV) return new Response(null, { status: 404 });
  let body: Payload;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  
  if (!SUPPORTED.includes(body.locale as Lang)) {
    return json({ error: 'invalid_locale' }, 400);
  }

  let promptLang: Lang;
  let existingNote: any = null;

  if (body.action === 'update') {
    if (!body.id) return json({ error: 'id_required' }, 400);

    const { data, error } = await supabase
      .from('notas')
      .select('*')
      .eq('id', body.id)
      .single();

    if (error || !data) return json({ error: 'note_not_found' }, 404);
    existingNote = data;

    const dbLang = data.language as Lang | null;
    promptLang = (dbLang && SUPPORTED.includes(dbLang)) ? dbLang : (body.locale as Lang);
  } else {
    if (!body.topic) return json({ error: 'topic_required' }, 400);
    promptLang = body.locale as Lang;
  }

  const languageDirective = getLanguageDirective(promptLang);
  const systemPrompt = buildSystemPrompt(languageDirective, body, existingNote);

  const query = body.action === 'update' ? existingNote.tema_principal : body.topic!;
  const sources = await tavilySearch(query);
  const result = await callDeepSeek(systemPrompt, sources, body, existingNote);

  if (body.action === 'create') {
    const newId = slugify(body.topic!);
    const { error } = await supabase.from('notas').insert({
      id: newId,
      tema_principal: result.title,
      resumen: result.body,
      language: promptLang,
      url: sources[0]?.url || '',
    });
    
    if (error) return json({ error: 'db_error', detail: error.message }, 500);
    return json({ ok: true, id: newId, language: promptLang, action: 'created' });
  }

  const { error } = await supabase
    .from('notas')
    .update({
      resumen: result.body,
      fecha: new Date().toISOString(),
    })
    .eq('id', body.id);

  if (error) return json({ error: 'db_error', detail: error.message }, 500);
  return json({ ok: true, id: body.id, language: promptLang, action: 'updated' });
};

function buildSystemPrompt(directive: string, body: Payload, existing: any | null): string {
  const base = `Eres el motor analítico de FARO, un proyecto de periodismo verificado.
REGLAS OBLIGATORIAS:
1. ${directive}
2. Toda afirmación debe poder rastrearse a una fuente.
3. Usa tipografía limpia, sin sensacionalismo (nada de clickbait).
4. Estructura la nota en: título, entradilla, cuerpo y "Fuentes verificadas" al final.
5. Devuelve SIEMPRE JSON válido con forma: { "title": "...", "body": "..." }`;

  if (body.action === 'update' && existing) {
    return `${base}

ACTUALIZANDO NOTA:
- Título: ${existing.tema_principal}
- Idioma original: ${existing.language}
- Texto actual:\n${existing.resumen}`;
  }
  return `${base}

CREANDO NOTA SOBRE: "${body.topic}"`;
}

async function tavilySearch(query: string) {
  const res = await pedirConLimite('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: import.meta.env.TAVILY_API_KEY,
      query,
      max_results: 5,
      search_depth: 'basic',
    }),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results ?? []).map((r: any) => ({ title: r.title, url: r.url, snippet: r.content }));
}

async function callDeepSeek(systemPrompt: string, sources: any[], body: Payload, existing: any | null) {
  const sourcesBlock = sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}\n${s.snippet}`).join('\n\n');
  const res = await pedirConLimite('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${import.meta.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Fuentes:\n\n${sourcesBlock}\n\nGenera la nota en JSON: {"title":"...","body":"..."}` },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    }),
  });
  if (!res.ok) throw new Error(`DeepSeek ${res.status}`);
  const data = await res.json();
  const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? '{}');
  return {
    title: parsed.title ?? (body.action === 'update' ? existing.tema_principal : body.topic),
    body: parsed.body ?? '',
  };
}

function slugify(input: string): string {
  return input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
}
