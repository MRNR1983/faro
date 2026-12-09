import type { APIRoute } from 'astro';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const { url, afirmaciones, resumen, tema_principal, figuras } = await request.json();
    if (!url || !afirmaciones || afirmaciones.length === 0) {
      return new Response(JSON.stringify({ error: 'Faltan datos para verificar' }), { status: 400 });
    }

    const query = afirmaciones.join(' ');
    const tavilyRes = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: import.meta.env.TAVILY_API_KEY,
        query: `Verificar hechos: ${query}`,
        search_depth: "advanced"
      })
    });
    
    const tavilyData = await tavilyRes.json();
    const evidenciaExterna = tavilyData.results?.map((r: any) => `[${r.title}](${r.url}): ${r.content}`).join('\n\n') || "Sin evidencia externa encontrada.";

    const dsRes = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        response_format: { type: "json_object" },
        messages: [
          { 
            role: "system", 
            content: `Eres un verificador de hechos. El usuario ha seleccionado estas afirmaciones: ${JSON.stringify(afirmaciones)}.
            Analiza cada una usando la evidencia externa.
            Devuelve un JSON con: 'ideas' (array de objetos con 'enunciado', 'estado_evidencia' (CON EVIDENCIA A FAVOR, EN CONTRA, SIN EVIDENCIA), 'explicacion', 'fuentes').` 
          },
          { role: "user", content: `EVIDENCIA:\n${evidenciaExterna}` }
        ]
      })
    });

    const dsData = await dsRes.json();
    if (!dsData.choices || !dsData.choices[0]) throw new Error(`DeepSeek Error: ${JSON.stringify(dsData)}`);

    const ideasEvaluadas = JSON.parse(dsData.choices[0].message.content).ideas;

    const notaFinal = {
      id: 'local-' + Date.now(),
      url,
      fecha: new Date().toISOString(),
      resumen,
      tema_principal,
      figuras,
      ideas: ideasEvaluadas
    };

    return new Response(JSON.stringify({ success: true, data: notaFinal }), { status: 200 });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
