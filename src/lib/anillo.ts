export const COLORES = { favor: '#388e3c', contra: '#d32f2f', sin: '#e0a100', fondo: '#eeeeee', texto: '#111111' };
export const TEXTO = { favor: '#2e6b31', contra: '#c62828', sin: '#8a6200' };
const SOBRE = { favor: '#ffffff', contra: '#ffffff', sin: '#3d2c00' };

export type Conteo = { favor: number; contra: number; sin: number };
export type Clave = keyof Conteo;

export function contar(ideas: { estado_evidencia?: string }[]): Conteo {
  const favor = ideas.filter(i => i.estado_evidencia?.includes('A FAVOR')).length;
  const contra = ideas.filter(i => i.estado_evidencia?.includes('EN CONTRA')).length;
  return { favor, contra, sin: ideas.length - favor - contra };
}

export function ordenEstados(c: Conteo): Clave[] {
  const base: Clave[] = ['contra', 'favor', 'sin'];
  return base.slice().sort((a, b) => c[b] - c[a]);
}

const limpio = (s: string) => s.replace(/[&<>"']/g, '');

export function semaforoSVG(c: Conteo, opciones: { tam?: number; etiquetas?: Record<Clave, string>; fuente?: string; separacion?: number } = {}): string {
  const d = opciones.tam ?? 32;
  const fuente = opciones.fuente ?? 'Inter, DejaVu Sans, Helvetica, Arial, sans-serif';
  const sep = opciones.separacion ?? Math.round(d * (opciones.etiquetas ? 0.3 : 0.35));
  const orden = ordenEstados(c);
  const tamEt = Math.round(d * 0.34);
  const anchoCelda = opciones.etiquetas ? Math.max(d, Math.round(tamEt * 0.58 * Math.max(...orden.map(k => opciones.etiquetas![k].length)))) : d;
  const ancho = anchoCelda * 3 + sep * 2;
  const alto = opciones.etiquetas ? d + Math.round(tamEt * 1.9) : d;
  const piezas = orden.map((k, i) => {
    const cx = i * (anchoCelda + sep) + anchoCelda / 2;
    const vacio = c[k] === 0;
    const circulo = vacio
      ? `<circle cx="${cx}" cy="${d / 2}" r="${d / 2 - 1.5}" fill="#ffffff" stroke="${COLORES[k]}" stroke-width="2"/>`
      : `<circle cx="${cx}" cy="${d / 2}" r="${d / 2}" fill="${COLORES[k]}"/>`;
    const numero = `<text x="${cx}" y="${d / 2 + d * 0.17}" text-anchor="middle" font-family="${fuente}" font-weight="700" font-size="${Math.round(d * 0.48)}" fill="${vacio ? TEXTO[k] : SOBRE[k]}">${c[k]}</text>`;
    const etiqueta = opciones.etiquetas ? `<text x="${cx}" y="${d + Math.round(tamEt * 1.45)}" text-anchor="middle" font-family="${fuente}" font-size="${tamEt}" fill="${TEXTO[k]}">${limpio(opciones.etiquetas[k])}</text>` : '';
    return circulo + numero + etiqueta;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">${piezas}</svg>`;
}

export function cuadrosSVG(c: Conteo, opciones: { lado?: number; columnas?: number; max?: number } = {}): string {
  const lado = opciones.lado ?? 16;
  const hueco = Math.max(2, Math.round(lado * 0.25));
  const total = c.favor + c.contra + c.sin;
  const max = opciones.max ?? 24;
  const escala = total > max ? max / total : 1;
  const orden = ordenEstados(c);
  const n = orden.map(k => (c[k] ? Math.max(1, Math.round(c[k] * escala)) : 0));
  const piezas = orden.flatMap((k, i) => Array(n[i]).fill(k)) as Clave[];
  const columnas = opciones.columnas ?? Math.min(piezas.length, 6);
  const filas = Math.max(1, Math.ceil(piezas.length / Math.max(1, columnas)));
  const ancho = Math.max(1, columnas) * (lado + hueco) - hueco;
  const alto = filas * (lado + hueco) - hueco;
  const rect = piezas.map((k, i) => `<rect x="${(i % columnas) * (lado + hueco)}" y="${Math.floor(i / columnas) * (lado + hueco)}" width="${lado}" height="${lado}" rx="${Math.round(lado * 0.22)}" fill="${COLORES[k]}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">${rect}</svg>`;
}
