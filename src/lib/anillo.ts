export const COLORES = { favor: '#2e7d32', contra: '#b4533a', sin: '#9e9e9e', fondo: '#ededed', texto: '#111111' };

export type Conteo = { favor: number; contra: number; sin: number };
export type Clave = keyof Conteo;

export function contar(ideas: { estado_evidencia?: string }[]): Conteo {
  const favor = ideas.filter(i => i.estado_evidencia?.includes('A FAVOR')).length;
  const contra = ideas.filter(i => i.estado_evidencia?.includes('EN CONTRA')).length;
  return { favor, contra, sin: ideas.length - favor - contra };
}

export function dominante(c: Conteo): Clave {
  const orden: Clave[] = ['contra', 'favor', 'sin'];
  return orden.reduce((a, b) => (c[b] > c[a] ? b : a), orden[0]);
}

export function anilloSVG(c: Conteo, opciones: { tam?: number; grosor?: number; etiqueta?: string; fuente?: string } = {}): string {
  const tam = opciones.tam ?? 96;
  const grosor = opciones.grosor ?? Math.max(6, Math.round(tam * 0.12));
  const r = (tam - grosor) / 2;
  const centro = tam / 2;
  const total = c.favor + c.contra + c.sin;
  const fuente = opciones.fuente ?? 'Inter, DejaVu Sans, Helvetica, Arial, sans-serif';
  const porPieza = total <= 12;
  const claves: Clave[] = ['favor', 'contra', 'sin'];
  const piezas: { k: Clave; n: number }[] = porPieza ? claves.flatMap(k => Array(c[k]).fill(0).map(() => ({ k, n: 1 }))) : claves.filter(k => c[k] > 0).map(k => ({ k, n: c[k] }));
  const circ = 2 * Math.PI * r;
  const hueco = piezas.length > 1 ? Math.min(circ * 0.02, grosor * 0.5) : 0;
  let recorrido = 0;
  const arcos = piezas.map(({ k, n }) => {
    const largo = total ? (circ * n) / total : 0;
    const visible = Math.max(0, largo - hueco);
    const arco = `<circle cx="${centro}" cy="${centro}" r="${r}" fill="none" stroke="${COLORES[k]}" stroke-width="${grosor}" stroke-dasharray="${visible.toFixed(2)} ${(circ - visible).toFixed(2)}" stroke-dashoffset="${(-recorrido).toFixed(2)}" transform="rotate(-90 ${centro} ${centro})"/>`;
    recorrido += largo;
    return arco;
  }).join('');
  const d = dominante(c);
  const numero = total ? c[d] : 0;
  const color = total ? COLORES[d] : COLORES.sin;
  const tamEtiqueta = opciones.etiqueta ? Math.round(Math.min(tam * 0.09, ((tam - 2 * grosor) * 0.82) / (opciones.etiqueta.length * 0.6))) : 0;
  const tamNum = Math.round(tam * (opciones.etiqueta ? 0.3 : 0.36));
  const etiqueta = opciones.etiqueta ? `<text x="${centro}" y="${centro + tamNum * 0.75}" text-anchor="middle" font-family="${fuente}" font-size="${tamEtiqueta}" font-weight="700" fill="${color}">${opciones.etiqueta.replace(/[&<>"']/g, '')}</text>` : '';
  const yNum = opciones.etiqueta ? centro + tamNum * 0.15 : centro + tamNum * 0.35;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}"><circle cx="${centro}" cy="${centro}" r="${r}" fill="none" stroke="${COLORES.fondo}" stroke-width="${grosor}"/>${arcos}<text x="${centro}" y="${yNum}" text-anchor="middle" font-family="${fuente}" font-size="${tamNum}" font-weight="900" fill="${color}">${numero}</text>${etiqueta}</svg>`;
}
