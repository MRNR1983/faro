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

export type TextosVector = { favor: string; contra: string; sabe: string; balance: string; de: string };

export function vectorSVG(c: Conteo, opciones: { ancho?: number; alto?: number; textos?: TextosVector; fuente?: string; compacto?: boolean } = {}): string {
  const W = opciones.ancho ?? 320;
  const H = opciones.alto ?? 200;
  const fuente = opciones.fuente ?? 'Inter, DejaVu Sans, Helvetica, Arial, sans-serif';
  const compacto = opciones.compacto ?? !opciones.textos;
  const tx = opciones.textos;
  const total = c.favor + c.contra + c.sin;
  const neto = c.favor - c.contra;
  const sabe = total ? (c.favor + c.contra) / total : 0;
  const bx = total ? neto / total : 0;
  const k: Clave = neto > 0 ? 'favor' : neto < 0 ? 'contra' : 'sin';
  const fs = compacto ? Math.max(10, Math.round(H * 0.13)) : Math.max(11, Math.round(H * 0.065));
  const izq = compacto ? 4 : Math.round(fs * 3.4);
  const der = compacto ? 4 : Math.round(fs * 0.8);
  const arr = compacto ? 4 : Math.round(fs * 1.4);
  const aba = compacto ? 4 : Math.round(fs * 2.4);
  const pw = W - izq - der;
  const ph = H - arr - aba;
  const x0 = izq + pw / 2;
  const y0 = arr + ph;
  const px = x0 + bx * (pw / 2);
  const py = y0 - sabe * ph;
  const color = COLORES[k];
  const largo = Math.hypot(px - x0, py - y0);
  const punta = Math.max(6, Math.round(Math.min(W, H) * (compacto ? 0.1 : 0.05)));
  let flecha = '';
  if (largo > punta * 0.8) {
    const ux = (px - x0) / largo, uy = (py - y0) / largo;
    const bx2 = px - ux * punta, by2 = py - uy * punta;
    const ox = -uy * punta * 0.55, oy = ux * punta * 0.55;
    flecha = `<line x1="${x0}" y1="${y0}" x2="${bx2.toFixed(1)}" y2="${by2.toFixed(1)}" stroke="${color}" stroke-width="${compacto ? 3 : Math.max(3, Math.round(fs * 0.3))}" stroke-linecap="round"/><path d="M${px.toFixed(1)} ${py.toFixed(1)} L${(bx2 + ox).toFixed(1)} ${(by2 + oy).toFixed(1)} L${(bx2 - ox).toFixed(1)} ${(by2 - oy).toFixed(1)} Z" fill="${color}"/>`;
  } else {
    flecha = `<circle cx="${px}" cy="${py}" r="${punta * 0.6}" fill="${color}"/>`;
  }
  const fondo = `<rect x="${izq}" y="${arr}" width="${pw / 2}" height="${ph}" fill="${COLORES.contra}" opacity="0.05"/><rect x="${x0}" y="${arr}" width="${pw / 2}" height="${ph}" fill="${COLORES.favor}" opacity="0.06"/><rect x="${izq}" y="${arr + ph * (2 / 3)}" width="${pw}" height="${ph / 3}" fill="${COLORES.sin}" opacity="0.14"/>`;
  const rejilla = [0.5, 1].map(v => `<line x1="${izq}" y1="${(y0 - v * ph).toFixed(1)}" x2="${izq + pw}" y2="${(y0 - v * ph).toFixed(1)}" stroke="#d9d9d9" stroke-dasharray="3 3"/>`).join('') + `<line x1="${x0}" y1="${arr}" x2="${x0}" y2="${y0}" stroke="#cfcfcf"/><line x1="${izq}" y1="${y0}" x2="${izq + pw}" y2="${y0}" stroke="#bbb"/>`;
  let textos = '';
  if (!compacto && tx) {
    const ejeY = [0, 50, 100].map(v => `<text x="${izq - 6}" y="${(y0 - (v / 100) * ph + fs * 0.35).toFixed(1)}" text-anchor="end" font-family="${fuente}" font-size="${fs}" fill="#666">${v}%</text>`).join('');
    const tituloY = `<text x="${izq}" y="${arr - fs * 0.5}" font-family="${fuente}" font-size="${fs}" font-weight="700" fill="#444">${limpio(tx.sabe)}</text>`;
    const ejeX = `<text x="${izq}" y="${y0 + fs * 1.4}" font-family="${fuente}" font-size="${fs}" fill="${TEXTO.contra}">${limpio(tx.contra)}</text><text x="${x0}" y="${y0 + fs * 1.4}" text-anchor="middle" font-family="${fuente}" font-size="${fs}" fill="#666">0</text><text x="${izq + pw}" y="${y0 + fs * 1.4}" text-anchor="end" font-family="${fuente}" font-size="${fs}" fill="${TEXTO.favor}">${limpio(tx.favor)}</text>`;
    const signo = neto > 0 ? `+${neto}` : neto < 0 ? `−${Math.abs(neto)}` : '0';
    const etq = `${signo} ${tx.de.replace('{t}', String(total))} · ${Math.round(sabe * 100)}% ${tx.sabe.toLowerCase()}`;
    const anchoEtq = etq.length * fs * 0.62;
    const xEtq = Math.min(Math.max(px + (bx >= 0 ? fs * 0.6 : -fs * 0.6), izq + (bx < 0 ? anchoEtq : 0)), izq + pw - (bx >= 0 ? anchoEtq : 0));
    const yEtq = Math.max(arr + fs, py - fs * 0.6);
    textos = ejeY + tituloY + ejeX + `<text x="${xEtq.toFixed(1)}" y="${yEtq.toFixed(1)}" text-anchor="${bx >= 0 ? 'start' : 'end'}" font-family="${fuente}" font-size="${Math.round(fs * 1.15)}" font-weight="700" fill="${TEXTO[k]}">${limpio(etq)}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${fondo}${rejilla}${flecha}${textos}</svg>`;
}
