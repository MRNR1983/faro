import type { APIRoute } from 'astro';
import { obtenerNotas, guardarNota, supabaseServer } from '../../lib/notas';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const { url, afirmaciones, resumen, tema_principal, figuras, idioma } = await request.json();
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
          { role: "system", content: `Eres un verificador de hechos. Analiza: ${JSON.stringify(afirmaciones)}. Usa la evidencia externa. Escribe los valores de 'enunciado' y 'explicacion' en el mismo idioma de las afirmaciones. Las claves del JSON van siempre exactamente así, sin traducir: ideas, enunciado, estado_evidencia, explicacion, fuentes. 'estado_evidencia' debe ser exactamente uno de estos valores, sin traducir: CON EVIDENCIA A FAVOR, EN CONTRA, SIN EVIDENCIA. Devuelve un JSON con: 'ideas' (array de objetos con 'enunciado', 'estado_evidencia' (CON EVIDENCIA A FAVOR, EN CONTRA, SIN EVIDENCIA), 'explicacion', 'fuentes').` },
          { role: "user", content: `EVIDENCIA:\n${evidenciaExterna}` }
        ]
      })
    });

    const dsData = await dsRes.json();
    if (!dsData.choices || !dsData.choices[0]) throw new Error(`DeepSeek Error`);
    const crudo = JSON.parse(dsData.choices[0].message.content);
    const lista = Array.isArray(crudo.ideas) ? crudo.ideas : (Object.values(crudo).find((v: any) => Array.isArray(v)) as any[] ?? []);
    const ideasEvaluadas = lista.map((i: any) => ({
      enunciado: i.enunciado ?? i.afirmacion ?? i.claim ?? '',
      estado_evidencia: i.estado_evidencia ?? i.estado ?? 'SIN EVIDENCIA',
      explicacion: i.explicacion ?? i.explicação ?? i.explanation ?? '',
      fuentes: Array.isArray(i.fuentes) ? i.fuentes : (i.fontes ?? i.sources ?? []),
    }));
    if (ideasEvaluadas.length === 0) throw new Error('La IA no devolvió afirmaciones evaluadas.');

    const previas = await obtenerNotas();
    const esMonopolio = Boolean(tema_principal) && previas.some(n => n.tema_principal === tema_principal && n.url !== url);

    const sello = Date.now();
    const existente = previas.find(n => n.url === url && n.url !== 'texto');
    const notaFinal = {
      id: existente?.id ?? (supabaseServer() ? 'n-' : 'local-') + sello,
      url, fecha: new Date().toISOString(), resumen, tema_principal, figuras, idioma, ideas: ideasEvaluadas, monopolio: esMonopolio
    };

    const errorGuardado = await guardarNota(notaFinal);
    if (errorGuardado) console.error('[faro] Guardado:', errorGuardado);
    const guardado = !errorGuardado;
    if (!guardado && !existente) notaFinal.id = 'local-' + sello;

    return new Response(JSON.stringify({ success: true, guardado, data: notaFinal }), { status: 200 });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};
