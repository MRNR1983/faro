import type { APIRoute } from 'astro';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    let textoOriginal = '';
    let urlOriginal = '';

    if (body.url) {
        urlOriginal = body.url;
        const tavilyRes = await fetch('https://api.tavily.com/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ api_key: import.meta.env.TAVILY_API_KEY, query: `Verificar noticia: ${body.url}`, search_depth: "advanced", include_raw_content: true })
        });
        const tavilyData = await tavilyRes.json();
        const notaOriginal = tavilyData.results?.find((r: any) => r.url.includes(new URL(body.url).hostname));
        textoOriginal = notaOriginal && notaOriginal.raw_content ? notaOriginal.raw_content : "No se pudo extraer el texto original.";
    } else if (body.text) {
        textoOriginal = body.text;
        urlOriginal = 'Extracto de texto';
    } else {
        return new Response(JSON.stringify({ error: 'Falta URL o Texto' }), { status: 400 });
    }

    const dsRes = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: "deepseek-chat",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `Eres un editor de verificación. Extrae entre 3 y 7 afirmaciones factuales verificables ÚNICAMENTE del texto. Devuelve un JSON con: 'resumen', 'tema_principal', 'figuras', 'afirmaciones' (array de strings).` },
          { role: "user", content: `Origen: ${urlOriginal}\n\nTEXTO:\n${textoOriginal}` }
        ]
      })
    });

    const dsData = await dsRes.json();
    if (!dsData.choices || !dsData.choices[0]) throw new Error(`DeepSeek API Error`);
    const resultado = JSON.parse(dsData.choices[0].message.content);

    return new Response(JSON.stringify({ success: true, data: resultado }), { status: 200 });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
