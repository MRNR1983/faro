import type { APIRoute } from 'astro';
import { pedirJSON } from '../../lib/ia';
import { normalizarEntidades } from '../../lib/notas';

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

    const resultado = await pedirJSON([
      { role: 'system', content: `You are a fact-checking editor. First detect the language of the source text. Then extract 3 to 7 verifiable factual claims ONLY from that text. Write every value in the SAME language as the source text: never translate it. Return a JSON object whose keys are exactly, untranslated:
idioma: two-letter code of the source text (es, en, pt...).
resumen: neutral summary, 2 to 4 sentences.
tema_principal: short topic title.
figuras: array of up to 6 objects {nombre, tipo} for people, institutions and experts named in the text; tipo is exactly one of: persona, institucion, experto (experto = analyst, academic or specialist quoted for their expertise).
afirmaciones: array of strings.
lenguaje: {nivel, marcas}. nivel is exactly one of: bajo, medio, alto, measuring emotionally loaded words, clickbait, insinuations and generalizations. marcas is an array of up to 6 objects {cita, razon}: cita MUST be copied word for word from the text (max 12 words); razon explains in one short sentence why it is loaded. If the text is neutral, nivel is bajo and marcas is empty.` },
      { role: 'user', content: `Origen: ${urlOriginal}\n\nTEXTO:\n${textoOriginal}` }
    ]);
    resultado.resumen = resultado.resumen ?? resultado.resumo ?? resultado.summary ?? '';
    resultado.tema_principal = resultado.tema_principal ?? resultado.tema ?? resultado.main_topic ?? '';
    const entidades = normalizarEntidades(resultado.figuras ?? resultado.entidades ?? []);
    resultado.entidades = entidades;
    resultado.figuras = entidades.map(e => e.nombre);
    if (!Array.isArray(resultado.afirmaciones)) {
      const lista = Object.values(resultado).find((v: any) => Array.isArray(v) && v.length > 0 && v.every((x: any) => typeof x === 'string'));
      resultado.afirmaciones = Array.isArray(lista) ? lista : [];
    }
    const plano = textoOriginal.toLowerCase().replace(/\s+/g, ' ');
    const lg = resultado.lenguaje ?? {};
    const marcas = (Array.isArray(lg.marcas) ? lg.marcas : []).map((m: any) => ({ cita: String(m?.cita ?? '').trim(), razon: String(m?.razon ?? '').trim() })).filter((m: any) => m.cita && plano.includes(m.cita.toLowerCase().replace(/\s+/g, ' ')));
    const nivel = ['bajo', 'medio', 'alto'].includes(lg.nivel) ? lg.nivel : 'bajo';
    resultado.lenguaje = { nivel: marcas.length === 0 && nivel !== 'bajo' ? 'bajo' : nivel, marcas };

    resultado.wayback_url = waybackUrl;
    resultado.fact_check = factCheckWarning;

    return new Response(JSON.stringify({ success: true, data: resultado }), { status: 200 });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
