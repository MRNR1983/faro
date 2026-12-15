import { COLORES, TEXTO, ordenEstados, type Conteo } from './anillo';

export type PuntoEspacio = { f: number; c: number; s: number; fecha?: string };
export type TextosEspacio = { favor: string; contra: string; sin: string };
export type Camara = { ay: number; ax: number };

export const CAMARA_BASE: Camara = { ay: -0.75, ax: 0.55 };

const limpio = (s: string) => String(s).replace(/[&<>"']/g, '');

export function escalaEspacio(puntos: PuntoEspacio[]): number {
  const max = Math.max(4, ...puntos.flatMap(p => [p.f, p.c, p.s]));
  return Math.ceil(max / 2) * 2;
}

export function proyectar(f: number, s: number, c: number, cam: Camara, escala: number, M: number, cx: number, cy: number): [number, number, number] {
  const X = (f - M / 2) * escala, Y = s * escala, Z = (c - M / 2) * escala;
  const x1 = X * Math.cos(cam.ay) - Z * Math.sin(cam.ay);
  const z1 = X * Math.sin(cam.ay) + Z * Math.cos(cam.ay);
  const y1 = Y * Math.cos(cam.ax) - z1 * Math.sin(cam.ax);
  const z2 = Y * Math.sin(cam.ax) + z1 * Math.cos(cam.ax);
  return [cx + x1, cy - y1, z2];
}

export function colorPunto(p: PuntoEspacio): keyof typeof COLORES & ('favor' | 'contra' | 'sin') {
  return p.f - p.c > 0.5 ? 'favor' : p.c - p.f > 0.5 ? 'contra' : 'sin';
}

export function mejorCamara(p: PuntoEspacio, M: number): Camara {
  let mejor = CAMARA_BASE, puntaje = -Infinity;
  for (let ay = -1.25; ay <= -0.25; ay += 0.1) {
    const cam = { ay, ax: CAMARA_BASE.ax };
    const o = proyectar(0, 0, 0, cam, 10, M, 0, 0);
    const q = proyectar(p.f, p.s, p.c, cam, 10, M, 0, 0);
    const base = proyectar(p.f, 0, p.c, cam, 10, M, 0, 0);
    const v = Math.hypot(q[0] - o[0], q[1] - o[1]) + 0.5 * Math.hypot(base[0] - o[0], base[1] - o[1]) - Math.abs(ay - CAMARA_BASE.ay) * 8;
    if (v > puntaje) { puntaje = v; mejor = cam; }
  }
  return mejor;
}

export function geometriaEspacio(ancho: number, alto: number, M: number, cam: Camara, margen: number) {
  const esquinas: [number, number, number][] = [];
  for (const f of [0, M]) for (const s of [0, M]) for (const c of [0, M]) esquinas.push(proyectar(f, s, c, cam, 1, M, 0, 0));
  const xs = esquinas.map(e => e[0]), ys = esquinas.map(e => e[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const escala = Math.min((ancho - 2 * margen) / w, (alto - 2 * margen) / h);
  const cx = ancho / 2 - ((Math.max(...xs) + Math.min(...xs)) / 2) * escala;
  const cy = alto / 2 - ((Math.max(...ys) + Math.min(...ys)) / 2) * escala;
  return { escala, cx, cy };
}

export function espacioSVG(puntos: PuntoEspacio[], opciones: { ancho?: number; alto?: number; textos?: TextosEspacio; fuente?: string; camara?: Camara } = {}): string {
  const W = opciones.ancho ?? 320, H = opciones.alto ?? 260;
  const fuente = opciones.fuente ?? 'Inter, DejaVu Sans, Helvetica, Arial, sans-serif';
  const tx = opciones.textos;
  if (!puntos.length) return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"></svg>`;
  const M = escalaEspacio(puntos);
  const actual = puntos[puntos.length - 1];
  const cam = opciones.camara ?? mejorCamara(actual, M);
  const fs = tx ? Math.max(10, Math.round(Math.min(W, H) * 0.05)) : 0;
  const { escala, cx, cy } = geometriaEspacio(W, H, M, cam, tx ? fs * 3.2 : Math.max(4, W * 0.04));
  const P = (f: number, s: number, c: number) => proyectar(f, s, c, cam, escala, M, cx, cy);
  const linea = (a: number[], b: number[], color: string, ancho: number, guion = '', opacidad = 1) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${color}" stroke-width="${ancho}"${guion ? ` stroke-dasharray="${guion}"` : ''}${opacidad < 1 ? ` opacity="${opacidad}"` : ''} stroke-linecap="round"/>`;
  const gris = '#d6d6d6';
  const fino = Math.max(0.6, W / 500);
  const partes: string[] = [];
  const piso = [P(0, 0, 0), P(M, 0, 0), P(M, 0, M), P(0, 0, M)].map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  partes.push(`<polygon points="${piso}" fill="#fafafa"/>`);
  for (let i = 0; i <= M; i++) {
    partes.push(linea(P(i, 0, 0), P(i, 0, M), gris, fino));
    partes.push(linea(P(0, 0, i), P(M, 0, i), gris, fino));
    if (i % 2 === 0) {
      partes.push(linea(P(0, i, 0), P(0, i, M), gris, fino, '3 4'));
      partes.push(linea(P(0, i, 0), P(M, i, 0), gris, fino, '3 4'));
      partes.push(linea(P(i, 0, 0), P(i, M, 0), gris, fino, '3 4'));
      partes.push(linea(P(0, 0, i), P(0, M, i), gris, fino, '3 4'));
    }
  }
  const ejeAncho = Math.max(1.5, W / 160);
  partes.push(linea(P(0, 0, 0), P(M + 0.5, 0, 0), COLORES.favor, ejeAncho));
  partes.push(linea(P(0, 0, 0), P(0, 0, M + 0.5), COLORES.contra, ejeAncho));
  partes.push(linea(P(0, 0, 0), P(0, M + 0.5, 0), COLORES.sin, ejeAncho));
  if (tx) {
    const etq = (p: number[], t: string, color: string, ancla = 'start', dx = 0, dy = 0) => `<text x="${(p[0] + dx).toFixed(1)}" y="${(p[1] + dy).toFixed(1)}" text-anchor="${ancla}" font-family="${fuente}" font-size="${fs}" font-weight="700" fill="${color}">${limpio(t)}</text>`;
    const pX = P(M + 1, 0, 0), pZ = P(0, 0, M + 1), pY = P(0, M + 0.9, 0);
    partes.push(etq(pX, tx.favor, TEXTO.favor, pX[0] > cx ? 'start' : 'end', 0, fs * 0.35));
    partes.push(etq(pZ, tx.contra, TEXTO.contra, pZ[0] > cx ? 'start' : 'end', 0, fs * 0.35));
    partes.push(etq(pY, tx.sin, TEXTO.sin, 'middle', 0, -fs * 0.3));
    for (let k = 2; k <= M; k += 2) {
      const num = (p: number[], dx: number, dy: number) => `<text x="${(p[0] + dx).toFixed(1)}" y="${(p[1] + dy).toFixed(1)}" text-anchor="middle" font-family="${fuente}" font-size="${Math.round(fs * 0.8)}" fill="#888">${k}</text>`;
      partes.push(num(P(k, 0, 0), 0, fs * 1.1));
      partes.push(num(P(0, 0, k), 0, fs * 1.1));
      partes.push(num(P(0, k, 0), -fs * 0.9, fs * 0.3));
    }
  }
  const o = P(0, 0, 0);
  const pts = puntos.map(p => P(p.f, p.s, p.c));
  for (let k = 1; k < pts.length; k++) partes.push(linea(pts[k - 1], pts[k], '#9e9e9e', Math.max(1, W / 260), '4 4'));
  pts.slice(0, -1).forEach(p => partes.push(`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${Math.max(2, W / 130).toFixed(1)}" fill="#bdbdbd"/>`));
  const q = pts[pts.length - 1];
  const k = colorPunto(actual);
  const color = COLORES[k];
  const base = P(actual.f, 0, actual.c);
  partes.push(linea(o, base, color, Math.max(1, W / 300), '2 3', 0.6));
  partes.push(linea(base, q, color, Math.max(1, W / 260), '2 3'));
  partes.push(linea(o, q, color, Math.max(2, W / 110), '', 0.55));
  partes.push(`<circle cx="${base[0].toFixed(1)}" cy="${base[1].toFixed(1)}" r="${Math.max(2, W / 110).toFixed(1)}" fill="${color}" opacity="0.3"/>`);
  partes.push(`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${Math.max(4, W / 40).toFixed(1)}" fill="${color}" stroke="#ffffff" stroke-width="${Math.max(1.5, W / 200).toFixed(1)}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${partes.join('')}</svg>`;
}

export function qrConCinta(qrSvg: string, conteo: Conteo, texto: string, lado: number, fuente = 'Inter, DejaVu Sans, Helvetica, Arial, sans-serif'): string {
  const k = ordenEstados(conteo)[0];
  const color = COLORES[k];
  const tinta = k === 'sin' ? '#3d2c00' : '#ffffff';
  const banda = Math.round(lado * 0.13);
  const interior = lado - banda * 2;
  const tam = Math.round(banda * 0.56);
  const r = Math.round(banda * 0.5);
  const medio = banda / 2;
  const ruta = `M ${medio + r} ${medio} H ${lado - medio - r} A ${r} ${r} 0 0 1 ${lado - medio} ${medio + r} V ${lado - medio - r} A ${r} ${r} 0 0 1 ${lado - medio - r} ${lado - medio} H ${medio + r} A ${r} ${r} 0 0 1 ${medio} ${lado - medio - r} V ${medio + r} A ${r} ${r} 0 0 1 ${medio + r} ${medio} Z`;
  const perimetro = 4 * (lado - banda) - (8 - 2 * Math.PI) * r;
  const frase = limpio(texto).toUpperCase() + ' · ';
  const anchoLetra = tam * 0.66;
  const porVuelta = Math.max(1, Math.floor(perimetro / (frase.length * anchoLetra)));
  const lleno = frase.repeat(porVuelta);
  const espaciado = Math.max(0, (perimetro - lleno.length * anchoLetra) / lleno.length);
  const id = `cinta-${Math.random().toString(36).slice(2, 8)}`;
  const qr = qrSvg.replace(/<svg([^>]*)>/, (_, attrs) => `<svg${String(attrs).replace(/\s(width|height|x|y)="[^"]*"/g, '')} x="${banda}" y="${banda}" width="${interior}" height="${interior}">`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}"><rect width="${lado}" height="${lado}" rx="${r * 2}" fill="${color}"/><rect x="${banda - 2}" y="${banda - 2}" width="${interior + 4}" height="${interior + 4}" fill="#ffffff"/>${qr}<defs><path id="${id}" d="${ruta}"/></defs><text font-family="${fuente}" font-size="${tam}" font-weight="700" fill="${tinta}" dominant-baseline="central" letter-spacing="${espaciado.toFixed(2)}"><textPath href="#${id}">${lleno}</textPath></text></svg>`;
}

export function puntosDeNota(nota: { fecha: string; ideas: { estado_evidencia?: string }[]; versiones?: { fecha: string; ideas: { estado_evidencia?: string }[] }[] }): PuntoEspacio[] {
  const cuenta = (ideas: { estado_evidencia?: string }[]) => {
    const f = ideas.filter(i => i.estado_evidencia?.includes('A FAVOR')).length;
    const c = ideas.filter(i => i.estado_evidencia?.includes('EN CONTRA')).length;
    return { f, c, s: ideas.length - f - c };
  };
  const puntos: PuntoEspacio[] = (nota.versiones ?? []).filter(v => Array.isArray(v.ideas) && v.ideas.length).map(v => ({ ...cuenta(v.ideas), fecha: v.fecha }));
  const ahora = { ...cuenta(nota.ideas ?? []), fecha: nota.versiones?.at(-1)?.fecha ?? nota.fecha };
  const ultimo = puntos[puntos.length - 1];
  if (!ultimo || ultimo.f !== ahora.f || ultimo.c !== ahora.c || ultimo.s !== ahora.s) puntos.push(ahora);
  return puntos;
}
