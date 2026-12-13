import type { APIRoute } from 'astro';
import { obtenerNotas, guardarNota, supabaseServer, normalizarEntidades, type Version, type Analisis, type NotaFaro } from '../../lib/notas';
import { pedirJSON } from '../../lib/ia';
import { huella } from '../../lib/huella';
import { calcularEco } from '../../lib/fuentes';

export const prerender = false;

async function versionesPrevias(n?: NotaFaro): Promise<Version[]> {
  if (!n) return [];
  if (n.versiones.length) return n.versiones;
  const ideas = n.ideas.map(i => ({ enunciado: i.enunciado ?? '', estado_evidencia: i.estado_evidencia ?? 'SIN EVIDENCIA', fuentes: i.fuentes ?? [] }));
  return [{ fecha: n.fecha, huella: await huella({ url: n.url, fecha: n.fecha, resumen: n.resumen, ideas }), resumen: n.resumen, ideas }];
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

export const POST: APIRoute = async ({ request }) => {
  try {
    const { url, afirmaciones, resumen, tema_principal, figuras, entidades, idioma, lenguaje } = await request.json();
    if (!url || !Array.isArray(afirmaciones) || afirmaciones.length === 0) return json({ error: 'Faltan datos' }, 400);

    const tavilyRes = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: import.meta.env.TAVILY_API_KEY, query: `Verificar hechos: ${afirmaciones.join(' ')}`.slice(0, 380), search_depth: 'advanced', max_results: 10 })
    });
    const tavilyData = await tavilyRes.json();
    const evidencia: { url: string; titulo: string; contenido: string }[] = (tavilyData.results ?? []).map((r: any) => ({ url: r.url, titulo: r.title ?? '', contenido: r.content ?? '' }));
    const evidenciaTexto = evidencia.map(e => `[${e.titulo}](${e.url}): ${e.contenido}`).join('\n\n') || 'Sin evidencia externa.';
    const urlsEvidencia = new Set(evidencia.map(e => e.url));

    const crudo = await pedirJSON([
      { role: 'system', content: `You are a fact checker. Evaluate these claims against the external evidence: ${JSON.stringify(afirmaciones)}. Write every text value in the SAME language as the claims (never translate them). Return a JSON object with exactly these untranslated keys:
ideas: array of objects {enunciado, estado_evidencia, explicacion, fuentes}. estado_evidencia is exactly one of these codes, untranslated: CON EVIDENCIA A FAVOR, EN CONTRA, SIN EVIDENCIA. fuentes is an array of URLs taken only from the evidence.
contexto_faltante: array of up to 5 objects {dato, fuente}: relevant context that the claims or the summary leave out, taken ONLY from the evidence; fuente MUST be one of the evidence URLs. If there is none, return an empty array.` },
      { role: 'user', content: `RESUMEN DE LA NOTA:\n${resumen ?? ''}\n\nEVIDENCIA:\n${evidenciaTexto}` }
    ]);

    const lista = Array.isArray(crudo.ideas) ? crudo.ideas : (Object.values(crudo).find((v: any) => Array.isArray(v)) as any[] ?? []);
    const estados = ['CON EVIDENCIA A FAVOR', 'EN CONTRA', 'SIN EVIDENCIA'];
    const ideasEvaluadas = lista.map((i: any) => {
      const estado = String(i.estado_evidencia ?? i.estado ?? '').toUpperCase();
      return {
        enunciado: String(i.enunciado ?? i.afirmacion ?? i.claim ?? ''),
        estado_evidencia: estados.find(e => estado.includes(e.replace('CON EVIDENCIA ', ''))) ?? 'SIN EVIDENCIA',
        explicacion: String(i.explicacion ?? i.explicação ?? i.explanation ?? ''),
        fuentes: (Array.isArray(i.fuentes) ? i.fuentes : (i.fontes ?? i.sources ?? [])).map(String).filter((u: string) => /^https?:\/\//.test(u)),
      };
    }).filter((i: any) => i.enunciado);
    if (ideasEvaluadas.length === 0) throw new Error('La IA no devolvió afirmaciones evaluadas.');

    const faltante = (Array.isArray(crudo.contexto_faltante) ? crudo.contexto_faltante : [])
      .map((f: any) => ({ dato: String(f?.dato ?? '').trim(), fuente: String(f?.fuente ?? '').trim() }))
      .filter((f: any) => f.dato && urlsEvidencia.has(f.fuente))
      .slice(0, 5);

    const citadas = [...new Set(ideasEvaluadas.flatMap((i: any) => i.fuentes))] as string[];
    const eco = calcularEco(evidencia, url, citadas);

    const previas = await obtenerNotas();
    const esMonopolio = Boolean(tema_principal) && previas.some(n => n.tema_principal === tema_principal && n.url !== url);
    const existente = url !== 'texto' ? previas.find(n => n.url === url) : undefined;

    const fecha = new Date().toISOString();
    const version: Version = {
      fecha,
      huella: await huella({ url, fecha, resumen: resumen ?? '', ideas: ideasEvaluadas }),
      resumen: resumen ?? '',
      ideas: ideasEvaluadas.map((i: any) => ({ enunciado: i.enunciado, estado_evidencia: i.estado_evidencia, fuentes: i.fuentes })),
    };
    const analisis: Analisis = {
      entidades: normalizarEntidades(entidades ?? figuras ?? []),
      lenguaje: lenguaje && typeof lenguaje === 'object' ? lenguaje : { nivel: 'bajo', marcas: [] },
      faltante,
      eco,
    };

    const sello = Date.now();
    const notaFinal = {
      id: existente?.id ?? (supabaseServer() ? 'n-' : 'local-') + sello,
      url, fecha, resumen, tema_principal,
      figuras: analisis.entidades?.map(e => e.nombre) ?? [],
      idioma,
      ideas: ideasEvaluadas,
      monopolio: esMonopolio,
      analisis,
      versiones: [...(await versionesPrevias(existente)), version],
    };

    const errorGuardado = await guardarNota(notaFinal);
    if (errorGuardado) console.error('[faro] Guardado:', errorGuardado);
    const guardado = !errorGuardado;
    if (!guardado && !existente) notaFinal.id = 'local-' + sello;

    return json({ success: true, guardado, data: notaFinal });
  } catch (error: any) {
    return json({ error: error.message }, 500);
  }
};
