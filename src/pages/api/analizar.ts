import type { APIRoute } from 'astro';
import { pedirConLimite } from '../../lib/red';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!import.meta.env.DEV) return new Response(null, { status: 404 });
  try {
    const body = await request.json();
    const url = body.url;
    
    if (!url) return new Response(JSON.stringify({ error: 'Falta URL' }), { status: 400 });

    const tavilyRes = await pedirConLimite('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: import.meta.env.TAVILY_API_KEY,
        query: `Verificar noticia: ${url}`,
        search_depth: "advanced",
        include_raw_content: true
      })
    });
    
    const tavilyData = await tavilyRes.json();
    if (!tavilyData.results) throw new Error(`Error de conexión con el buscador.`);
    
    const notaOriginal = tavilyData.results.find((r: any) => r.url.includes(new URL(url).hostname));
    const textoOriginal = notaOriginal && notaOriginal.raw_content ? notaOriginal.raw_content : "No se pudo extraer el texto original.";
    
    const evidenciaExterna = tavilyData.results
      .filter((r: any) => !r.url.includes(new URL(url).hostname))
      .map((r: any) => `[${r.title}](${r.url}): ${r.content}`)
      .join('\n\n');

    const dsRes = await pedirConLimite('https://api.deepseek.com/chat/completions', {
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
            content: `Eres un editor de verificación de hechos riguroso.
            
            REGLAS ESTRICTAS:
            1. Extrae entre 1 y 5 afirmaciones factuales verificables ÚNICAMENTE del texto original.
            2. NO INVENTES NADA. Ignora la evidencia externa si habla de otros temas.
            3. REGLA DE ORO SOBRE FECHAS: Extrae la fecha exacta leyendo el TEXTO ORIGINAL. Si el texto original dice "miércoles 9 de diciembre", escribe "9 de diciembre". PROHIBIDO usar fechas de la evidencia externa.
            4. Si la noticia es de última hora y no hay evidencia, asigna 'SIN EVIDENCIA' y añade: "Información en desarrollo, aún sin reportes oficiales cruzados".
            5. Devuelve un JSON con: 'resumen', 'tema_principal', 'figuras', 'ideas' (con 'enunciado', 'estado_evidencia', 'explicacion', 'fuentes').` 
          },
          { 
            role: "user", 
            content: `URL: ${url}\n\nTEXTO ORIGINAL:\n${textoOriginal}\n\nEVIDENCIA EXTERNA:\n${evidenciaExterna}` 
          }
        ]
      })
    });

    const dsData = await dsRes.json();
    if (!dsData.choices || !dsData.choices[0]) throw new Error(`Error al procesar la nota.`);

    const resultado = JSON.parse(dsData.choices[0].message.content);
    return new Response(JSON.stringify({ success: true, data: resultado }), { status: 200 });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
