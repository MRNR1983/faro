import fs from 'node:fs';
import path from 'node:path';
import { tavily } from '@tavily/core';
import 'dotenv/config';
import { procesarConDeepSeekWeb } from './deepseek-web';
import { jsonrepair } from 'jsonrepair';

const tvly = tavily({ apiKey: process.env.TAVILY_API_KEY });
const promptExtraccion = fs.readFileSync(path.resolve('prompts/01-extraccion.md'), 'utf8');

const figurasPath = path.resolve('data/figuras.json');
const temasPath = path.resolve('data/temas.json');

function getFechaHoy() {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

export async function procesarNotaCompleta(texto: string, urlReal: string) {
  const fechaHoy = getFechaHoy();
  let figuras = JSON.parse(fs.readFileSync(figurasPath, 'utf8'));
  let temas = JSON.parse(fs.readFileSync(temasPath, 'utf8'));

  console.log('1️⃣ Verificando si es noticia...');
  const checkRaw = await procesarConDeepSeekWeb(`Responde solo JSON {"es_noticia": true/false} para: ${texto.slice(0, 500)}`);
  try {
    const check = JSON.parse(jsonrepair(checkRaw));
    if (!check.es_noticia) return null;
  } catch (e) {}

  console.log('2️⃣ Extrayendo ideas para búsqueda...');
  const preRaw = await procesarConDeepSeekWeb(`Extrae las 2 afirmaciones principales de este texto en JSON: {"ideas": [{"texto": "..."}]} \n\nTexto: ${texto.slice(0, 5000)}`);
  let preParsed: { ideas: { texto: string }[] } = { ideas: [] };
  try { preParsed = JSON.parse(jsonrepair(preRaw)); } catch (e) {}

  console.log('3️⃣ Buscando evidencia A FAVOR y EN CONTRA (Tavily)...');
  let contextoWeb = "";
  const apiKey = process.env.TAVILY_API_KEY;
  
  if (!apiKey || apiKey === 'TU_LLAVE_AQUI') {
    console.log('⚠️ No hay TAVILY_API_KEY. Saltando búsqueda web.');
    contextoWeb = "No se realizó búsqueda web (falta API Key).";
  } else {
    for (const idea of preParsed.ideas || []) {
      try {
        const resFavor = await tvly.search(`${idea.texto} confirmado`, { maxResults: 2, searchDepth: "basic" });
        const resContra = await tvly.search(`${idea.texto} desmentido falso`, { maxResults: 2, searchDepth: "basic" });
        
        contextoWeb += `IDEA: ${idea.texto}\n`;
        resFavor.results.forEach((r: any) => { contextoWeb += `[A FAVOR] ${r.title} (${r.url}): ${r.content.slice(0, 150)}...\n`; });
        resContra.results.forEach((r: any) => { contextoWeb += `[EN CONTRA] ${r.title} (${r.url}): ${r.content.slice(0, 150)}...\n`; });
      } catch (e) { console.log("⚠️ Error en búsqueda de Tavily, continuando..."); }
    }
  }

  console.log('4️⃣ Clasificando y cotejando con DeepSeek...');
  
  // EL EJEMPLO AHORA ESTÁ COMPLETO
  const ejemplo = JSON.stringify({ 
    es_noticia: true, 
    resumen_nota: {es: "Resumen", en: "Summary"}, 
    ideas: [{ 
      idea_es: "Ejemplo de idea", 
      idea_en: "Example", 
      figura: "sheinbaum", 
      tema: "aranceles-tmec", 
      tipo_enunciado: "HECHO", 
      estado_evidencia: "CON EVIDENCIA A FAVOR", 
      cotejo_resumen: "Confirmado por El Financiero", 
      fuentes_links: ["https://elfinanciero.com.mx"] 
    }] 
  }, null, 2);

  const promptFinal = `
    FECHA DE HOY: ${fechaHoy}
    CONTEXTO WEB:
    ${contextoWeb}
    NOTA:
    ${texto.slice(0, 10000)}
    REGLA ESTRICTA: Usa los 3 estados de evidencia definidos. No uses horas. Llena el arreglo de ideas.
    Devuelve JSON:\n${ejemplo}
  `;

  const raw = await procesarConDeepSeekWeb(promptFinal);
  
  try {
    const rawReparado = jsonrepair(raw);
    const parsed = JSON.parse(rawReparado);

    if (parsed.nuevas_figuras) {
      for (const slug of parsed.nuevas_figuras) {
        if (!figuras.find((f: any) => f.slug === slug)) {
          figuras.push({ slug, nombre: slug.replace(/-/g, ' '), nivel: "mencion", temas: ["general"] });
        }
      }
      fs.writeFileSync(figurasPath, JSON.stringify(figuras, null, 2));
    }

    const notaId = `${fechaHoy}-${Math.floor(Math.random() * 9000) + 1000}`;
    const notaDir = path.resolve(`data/notas/${notaId}`);
    if (!fs.existsSync(notaDir)) fs.mkdirSync(notaDir, { recursive: true });

    const documento = { 
      id: notaId, 
      url: urlReal, 
      fecha: fechaHoy, 
      resumen: parsed.resumen_nota, 
      ideas: parsed.ideas 
    };
    
    fs.writeFileSync(path.join(notaDir, 'index.json'), JSON.stringify(documento, null, 2));
    console.log(`✅ Nota guardada en data/notas/${notaId}`);
    return documento;
  } catch (e) {
    console.error('❌ Error incluso después de reparar:', raw);
    return null;
  }
}
