import type { APIRoute } from 'astro';
import { createClient } from '@supabase/supabase-js';
import { loadTodasLasNotas } from '../../lib/data';

export const prerender = false;

const supabase = createClient(
  import.meta.env.SUPABASE_URL,
  import.meta.env.SUPABASE_ANON_KEY
);

export const POST: APIRoute = async ({ request }) => {
  try {
    const { url, afirmaciones, resumen, tema_principal, figuras, wayback_url, fact_check } = await request.json();
    if (!url || !afirmaciones || afirmaciones.length === 0) {
      return new Response(JSON.stringify({ error: 'Faltan datos' }), { status: 400 });
    }

    const query = afirmaciones.join(' ');
    const tavilyRes = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: import.meta.env.TAVILY_API_KEY, query: `Verificar hechos: ${query}`, search_depth: "advanced" })
    });
    
    const tavilyData = await tavilyRes.json();
    const evidenciaExterna = tavilyData.results?.map((r: any) => `[${r.title}](${r.url}): ${r.content}`).join('\n\n') || "Sin evidencia externa.";

    const dsRes = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: "deepseek-chat",
        response_format: { type: "json_object" },
        messages: [
          { 
            role: "system", 
            content: `Eres un verificador de hechos crítico. Tema: "${tema_principal}".
            Analiza estas afirmaciones: ${JSON.stringify(afirmaciones)}.
            REGLA DE CONFIABILIDAD: Evalúa cada fuente basándote en el TEMA. Un sitio .gob es confiable para censos, pero puede ser sesgado en política. Un blog es confiable en videojuegos.
            Devuelve un JSON con: 'ideas' (array de objetos con 'enunciado', 'estado_evidencia' (CON EVIDENCIA A FAVOR, EN CONTRA, SIN EVIDENCIA), 'explicacion', y 'fuentes_evaluadas' (array con 'url', 'nivel_confianza' (ALTA, MEDIA, BAJA) y 'razon_confianza')).` 
          },
          { role: "user", content: `EVIDENCIA:\n${evidenciaExterna}` }
        ]
      })
    });

    const dsData = await dsRes.json();
    if (!dsData.choices || !dsData.choices[0]) throw new Error(`DeepSeek Error`);
    const ideasEvaluadas = JSON.parse(dsData.choices[0].message.content).ideas;

    const notasLocales = loadTodasLasNotas();
    const { data: notasSupabase } = await supabase.from('notas').select('tema_principal');
    const todosLosTemas = [
        ...notasLocales.map(n => n.tema_principal).filter(Boolean),
        ...(notasSupabase || []).map(n => n.tema_principal).filter(Boolean)
    ];
    const esMonopolio = todosLosTemas.includes(tema_principal);

    const notaFinal = {
      id: 'local-' + Date.now(),
      url, fecha: new Date().toISOString(), resumen, tema_principal, figuras, ideas: ideasEvaluadas, monopolio: esMonopolio,
      wayback_url: wayback_url || null,
      fact_check: fact_check || null
    };

    const { error: dbError } = await supabase.from('notas').insert([notaFinal]);
    if (dbError) console.error("DB Error:", dbError.message);

    return new Response(JSON.stringify({ success: true, data: notaFinal }), { status: 200 });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
