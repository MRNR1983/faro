import type { APIRoute } from 'astro';
import { createClient } from '@supabase/supabase-js';
import { loadTodasLasNotas } from '../../lib/data';

export const prerender = false;

// Crear cliente de Supabase SOLO si las variables existen
const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseKey = import.meta.env.SUPABASE_ANON_KEY;
const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

export const POST: APIRoute = async ({ request }) => {
  try {
    const { url, afirmaciones, resumen, tema_principal, figuras } = await request.json();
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
          { role: "system", content: `Eres un verificador de hechos. Analiza: ${JSON.stringify(afirmaciones)}. Usa la evidencia externa. Devuelve un JSON con: 'ideas' (array de objetos con 'enunciado', 'estado_evidencia' (CON EVIDENCIA A FAVOR, EN CONTRA, SIN EVIDENCIA), 'explicacion', 'fuentes').` },
          { role: "user", content: `EVIDENCIA:\n${evidenciaExterna}` }
        ]
      })
    });

    const dsData = await dsRes.json();
    if (!dsData.choices || !dsData.choices[0]) throw new Error(`DeepSeek Error`);
    const ideasEvaluadas = JSON.parse(dsData.choices[0].message.content).ideas;

    // Lógica de Monopolio
    const notasLocales = loadTodasLasNotas();
    let temasSupabase: string[] = [];
    
    if (supabase) {
        const { data } = await supabase.from('notas').select('tema_principal');
        if (data) temasSupabase = data.map(n => n.tema_principal).filter(Boolean);
    }

    const todosLosTemas = [
        ...notasLocales.map(n => n.tema_principal).filter(Boolean),
        ...temasSupabase
    ];
    const esMonopolio = todosLosTemas.includes(tema_principal);

    const notaFinal = {
      id: 'local-' + Date.now(),
      url, fecha: new Date().toISOString(), resumen, tema_principal, figuras, ideas: ideasEvaluadas, monopolio: esMonopolio
    };

    // Guardar en Supabase si está disponible
    if (supabase) {
        const { error: dbError } = await supabase.from('notas').insert([notaFinal]);
        if (dbError) console.error("DB Error:", dbError.message);
    }

    return new Response(JSON.stringify({ success: true, data: notaFinal }), { status: 200 });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
