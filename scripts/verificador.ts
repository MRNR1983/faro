import { search, SafeSearchType } from 'duck-duck-scrape';
import ollama from 'ollama';
import fs from 'node:fs';
import path from 'node:path';

const MODEL = 'qwen2.5:7b';

export async function buscarReferentes(cita: string) {
  console.log(`🔍 Buscando referentes en internet para: "${cita.slice(0, 50)}..."`);
  
  try {
    const searchResults = await search(cita, { safeSearch: SafeSearchType.MODERATE });
    
    if (!searchResults.results || searchResults.results.length === 0) {
      console.log('⚠️ No se encontraron resultados en la web.');
      return [];
    }

    const topResultados = searchResults.results.slice(0, 4).map(r => ({
      titulo: r.title,
      url: r.url,
      extracto: r.description
    }));

    return topResultados;
  } catch (e) {
    console.error('❌ Error en la búsqueda web:', e);
    return [];
  }
}

export async function evaluarContraste(cita: string, referentes: any[]) {
  if (referentes.length === 0) return null;

  console.log('🧠 Evaluando contraste con la IA...');
  const prompt = `
    Eres un verificador de hechos estrictamente descriptivo. 
    Tu tarea es comparar una cita con los resultados de búsqueda web provistos.
    NO uses palabras como "falso", "mentira" o "incongruente".
    Solo determina si los referentes "coinciden" o "se apartan" de la cita.

    CITA ORIGINAL: "${cita}"
    
    RESULTADOS DE LA WEB:
    ${JSON.stringify(referentes, null, 2)}
    
    Devuelve un JSON con este formato exacto:
    {
      "evaluacion": "coincide | se_aparta | sin_datos",
      "justificacion": "Una línea explicando por qué, citando el título del resultado."
    }
  `;

  try {
    const response = await ollama.chat({
      model: MODEL,
      messages: [{ role: 'user', content: prompt }],
      format: 'json',
      options: { temperature: 0 }
    });
    return JSON.parse(response.message.content);
  } catch (e) {
    console.error('❌ Error al evaluar:', e);
    return null;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const citaPrueba = "El COVID-19 produce VIH";
  buscarReferentes(citaPrueba).then(async (refs) => {
    console.log('✅ Referentes encontrados:', refs.length);
    const evaluacion = await evaluarContraste(citaPrueba, refs);
    console.log('⚖️ Veredicto del sistema:', evaluacion);
  });
}
