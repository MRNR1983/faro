import type { APIRoute } from 'astro';

export const prerender = false;

const MINIMO = 400;
const normal = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/amp\//, '/').replace(/\/$/, '');

async function textoDeLaNota(url: string): Promise<string> {
  const key = import.meta.env.TAVILY_API_KEY;
  try {
    const r = await fetch('https://api.tavily.com/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ api_key: key, urls: [url], extract_depth: 'advanced' })
    });
    const d = await r.json();
    const t = d.results?.[0]?.raw_content ?? '';
    if (t.length >= MINIMO) return t.slice(0, 20000);
  } catch (e) { console.error('[faro] Tavily extract:', e); }
  try {
    const r = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: key, query: url, search_depth: 'advanced', include_raw_content: true, max_results: 10 })
    });
    const d = await r.json();
    const exacta = d.results?.find((x: any) => normal(x.url) === normal(url));
    if (exacta?.raw_content?.length >= MINIMO) return exacta.raw_content.slice(0, 20000);
  } catch (e) { console.error('[faro] Tavily search:', e); }
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh) FaroBot' } });
    const html = await r.text();
    const t = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length >= MINIMO) return t.slice(0, 20000);
  } catch (e) { console.error('[faro] Lectura directa:', e); }
  return '';
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    let textoOriginal = '';
    let urlOriginal = '';
    let waybackUrl = null;
    let factCheckWarning = null;

    if (body.url) {
        urlOriginal = body.url;
        
        // 1. Wayback Machine
        try {
            const wbRes = await fetch(`http://archive.org/wayback/available?url=${encodeURIComponent(body.url)}`);
            const wbData = await wbRes.json();
            if (wbData.archived_snapshots && wbData.archived_snapshots.closest) {
                waybackUrl = wbData.archived_snapshots.closest.url;
            }
        } catch(e) { console.log("Error Wayback", e); }

        textoOriginal = await textoDeLaNota(body.url);
        if (!textoOriginal) {
            return new Response(JSON.stringify({ error: 'No se pudo leer el texto de esta URL. Prueba pegando el texto en la pestaña TEXTO.' }), { status: 422 });
        }
    } else if (body.text) {
        textoOriginal = body.text;
        urlOriginal = 'Extracto de texto';
    } else {
        return new Response(JSON.stringify({ error: 'Falta URL o Texto' }), { status: 400 });
    }

    // 3. Google Fact Check API
    if (import.meta.env.GOOGLE_FACT_CHECK_API_KEY && textoOriginal.length > 20) {
        try {
            const query = textoOriginal.substring(0, 100);
            const fcRes = await fetch(`https://factchecktools.googleapis.com/v1alpha1/claims:search?query=${encodeURIComponent(query)}&key=${import.meta.env.GOOGLE_FACT_CHECK_API_KEY}`);
            const fcData = await fcRes.json();
            if (fcData.claims && fcData.claims.length > 0) {
                const claim = fcData.claims[0];
                factCheckWarning = {
                    publisher: claim.claimReview[0].publisher.name,
                    rating: claim.claimReview[0].textualRating,
                    url: claim.claimReview[0].url
                };
            }
        } catch(e) { console.log("Error FactCheck", e); }
    }

    // 4. Extraer afirmaciones con DeepSeek
    const dsRes = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${import.meta.env.DEEPSEEK_API_KEY}` },
      body: JSON.stringify({
        model: "deepseek-chat",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `Eres un editor de verificación. Extrae entre 3 y 7 afirmaciones factuales verificables ÚNICAMENTE del texto. Los VALORES de 'resumen', 'tema_principal', 'figuras' y 'afirmaciones' van en el mismo idioma del texto original (si el texto está en inglés, en inglés; si está en portugués, en portugués). Las CLAVES del JSON van siempre exactamente así, sin traducir: resumen, tema_principal, figuras, idioma, afirmaciones. Devuelve un JSON con: 'resumen', 'tema_principal', 'figuras', 'idioma' (código de dos letras del texto original, por ejemplo es, en, pt), 'afirmaciones' (array de strings).` },
          { role: "user", content: `Origen: ${urlOriginal}\n\nTEXTO:\n${textoOriginal}` }
        ]
      })
    });

    const dsData = await dsRes.json();
    if (!dsData.choices || !dsData.choices[0]) throw new Error(`DeepSeek API Error`);
    const resultado = JSON.parse(dsData.choices[0].message.content);
    if (!Array.isArray(resultado.afirmaciones)) {
      const lista = Object.values(resultado).find((v: any) => Array.isArray(v) && v.length > 0 && v.every((x: any) => typeof x === 'string') && v !== resultado.figuras);
      resultado.afirmaciones = Array.isArray(lista) ? lista : [];
    }

    resultado.wayback_url = waybackUrl;
    resultado.fact_check = factCheckWarning;

    return new Response(JSON.stringify({ success: true, data: resultado }), { status: 200 });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
