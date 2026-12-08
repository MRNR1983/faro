import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('data');

export type Idea = {
  idea_es: string; idea_en: string; figura: string; tema: string;
  tipo_enunciado: string; estado_evidencia: string;
  cotejo_resumen?: string; fuentes_links?: string[];
  base_opinion_es?: string; base_opinion_cotejo?: string; base_opinion_links?: string[];
};

export type Nota = { id: string; url: string; fecha: string; resumen: any; ideas: Idea[]; };

export function loadTemas(): { slug: string; titulo: string; snapshot: string }[] {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'temas.json'), 'utf8')); } catch(e) { return []; }
}
export function loadFiguras(): { slug: string; nombre: string; nivel: string; temas: string[] }[] {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'figuras.json'), 'utf8')); } catch(e) { return []; }
}
export function loadNota(id: string): Nota | null {
  const file = path.join(root, 'notas', id, 'index.json');
  if (!fs.existsSync(file)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!data.url || !data.ideas || !Array.isArray(data.ideas) || data.ideas.length === 0) return null;
    return data;
  } catch (e) { return null; }
}
export function loadTodasLasNotas(): Nota[] {
  const dir = path.join(root, 'notas');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => fs.statSync(path.join(dir, f)).isDirectory()).map(f => loadNota(f)).filter((n): n is Nota => n !== null);
}
export function loadGlosarioFuentes() {
  const notas = loadTodasLasNotas();
  const urls = new Set<string>();
  notas.forEach(n => {
    n.ideas?.forEach(i => {
      i.fuentes_links?.forEach(u => urls.add(u));
      i.base_opinion_links?.forEach(u => urls.add(u));
    });
  });
  return Array.from(urls).map(url => {
    try { return { url, hostname: new URL(url).hostname }; } catch(e) { return { url, hostname: 'desconocido' }; }
  }).sort((a, b) => a.hostname.localeCompare(b.hostname));
}
export function fechaHumana(iso: string): string {
  try {
    const d = new Date(iso);
    const abs = d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
    const dias = Math.floor((Date.now() - d.getTime()) / 86400000);
    const rel = dias < 60 ? `hace ${dias} días` : dias < 730 ? `hace ${Math.floor(dias/30)} meses` : `hace ${Math.floor(dias/365)} años`;
    return `${abs} · ${rel}`;
  } catch(e) { return iso; }
}
