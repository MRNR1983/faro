import type { APIRoute } from 'astro';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const url = body.url;
    
    if (!url) return new Response(JSON.stringify({ error: 'Falta URL' }), { status: 400 });

    // 1. Buscar evidencia en Tavily
    const tavilyRes = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: import.meta.env.TAVILY_API_KEY,
        query: `Verificar noticia: ${url}`,
        search_depth: "advanced",
        include_raw_content: false
      })
    });
    
    const tavilyData = await tavilyRes.json();
    if (!tavilyData.results) {
       throw new Error(`Tavily API Error: ${JSON.stringify(tavilyData)}`);
    }
    const contexto = tavilyData.results.map((r: any) => `${r.title}: ${r.content}`).join('\n\n');

    // 2. Clasificar con DeepSeek API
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
            content: "Eres un verificador de hechos. Analiza el texto y devuelve un JSON con: 'resumen' (string), 'ideas' (array de objetos con 'enunciado', 'estado_evidencia' ('CON EVIDENCIA A FAVOR', 'EN CONTRA' o 'SIN EVIDENCIA'), 'explicacion' y 'fuentes' (array de urls))." 
          },
          { 
            role: "user", 
            content: `URL original: ${url}\n\nEvidencia encontrada:\n${contexto}` 
          }
        ]
      })
    });

    const dsData = await dsRes.json();
    
    // Validar si DeepSeek devolvió un error (ej. falta de saldo o API key mala)
    if (!dsData.choices || !dsData.choices[0]) {
      throw new Error(`DeepSeek API Error: ${JSON.stringify(dsData)}`);
    }

    const resultado = JSON.parse(dsData.choices[0].message.content);

    return new Response(JSON.stringify({ success: true, data: resultado }), { status: 200 });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
