import type { APIRoute } from 'astro';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const url = body.url;
    
    if (!url) return new Response(JSON.stringify({ error: 'Falta URL' }), { status: 400 });

    // 1. Buscar evidencia en Tavily y extraer el TEXTO CRUDO de la URL
    const tavilyRes = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: import.meta.env.TAVILY_API_KEY,
        query: `Verificar noticia: ${url}`,
        search_depth: "advanced",
        include_raw_content: true // <--- CRUCIAL: Obliga a Tavily a leer el texto de la nota
      })
    });
    
    const tavilyData = await tavilyRes.json();
    if (!tavilyData.results) {
       throw new Error(`Tavily API Error: ${JSON.stringify(tavilyData)}`);
    }
    
    // Separar la evidencia de la nota original (si Tavily la encontró)
    const notaOriginal = tavilyData.results.find((r: any) => r.url.includes(new URL(url).hostname));
    const textoOriginal = notaOriginal && notaOriginal.raw_content ? notaOriginal.raw_content : "No se pudo extraer el texto original, usa la URL como referencia.";
    
    // El resto es evidencia externa
    const evidenciaExterna = tavilyData.results
      .filter((r: any) => !r.url.includes(new URL(url).hostname))
      .map((r: any) => `[${r.title}](${r.url}): ${r.content}`)
      .join('\n\n');

    // 2. Clasificar con DeepSeek API (PROMPT ANTI-ALUCINACIONES)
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
            content: `Eres un editor de verificación de hechos de élite y extremadamente riguroso.
            
            Vas a recibir: 1) El texto de una noticia original. 2) Evidencia externa encontrada en la web.
            
            REGLAS ESTRICTAS:
            1. Extrae entre 1 y 5 afirmaciones factuales verificables ÚNICAMENTE del texto de la noticia original.
            2. NO INVENTES NADA. Si la evidencia externa habla de eventos de otros años o temas distintos, IGNÓRALA.
            3. Si la noticia es de "última hora" (ej. un sismo hoy) y no hay evidencia externa, asigna 'SIN EVIDENCIA' y en la explicación añade: "Posiblemente debido a la rapidez de la información de última hora, aún no hay reportes oficiales cruzados".
            4. Asigna 'estado_evidencia': 'CON EVIDENCIA A FAVOR', 'EN CONTRA' o 'SIN EVIDENCIA'.
            5. Devuelve un JSON estricto con:
               - 'resumen': (máximo 3 líneas).
               - 'tema_principal': (1 o 2 palabras, ej. "Sismos", "Política").
               - 'figuras': (array de 1 a 3 nombres propios o instituciones clave mencionadas en la nota original).
               - 'ideas': (array de objetos con 'enunciado', 'estado_evidencia', 'explicacion', 'fuentes' (array de urls)).` 
          },
          { 
            role: "user", 
            content: `URL: ${url}\n\nTEXTO DE LA NOTICIA ORIGINAL:\n${textoOriginal}\n\nEVIDENCIA EXTERNA ENCONTRADA:\n${evidenciaExterna}` 
          }
        ]
      })
    });

    const dsData = await dsRes.json();
    
    if (!dsData.choices || !dsData.choices[0]) {
      throw new Error(`DeepSeek API Error: ${JSON.stringify(dsData)}`);
    }

    const resultado = JSON.parse(dsData.choices[0].message.content);

    return new Response(JSON.stringify({ success: true, data: resultado }), { status: 200 });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
