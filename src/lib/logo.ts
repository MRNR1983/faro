import { MARCA } from './marca';

const LETRAS = 'M0.2797 -0.5869V-0.1420H0.3471Q0.4624 -0.1420 0.5231 -0.1992Q0.5839 -0.2563 0.5839 -0.3652Q0.5839 -0.4736 0.5234 -0.5302Q0.4628 -0.5869 0.3471 -0.5869ZM0.0917 -0.7290H0.2900Q0.4560 -0.7290 0.5373 -0.7053Q0.6186 -0.6816 0.6767 -0.625Q0.7280 -0.5756 0.7529 -0.5112Q0.7778 -0.4467 0.7778 -0.3652Q0.7778 -0.2827 0.7529 -0.2180Q0.7280 -0.1533 0.6767 -0.1040Q0.6181 -0.0473 0.5361 -0.0236Q0.4541 0.0 0.2900 0.0H0.0917Z M1.4096 -0.7060V-0.5517Q1.3496 -0.5786 1.2924 -0.5922Q1.2353 -0.6059 1.1845 -0.6059Q1.1171 -0.6059 1.0849 -0.5874Q1.0527 -0.5688 1.0527 -0.5297Q1.0527 -0.5004 1.0744 -0.4841Q1.0961 -0.4677 1.1533 -0.4560L1.2333 -0.4399Q1.3549 -0.4155 1.4062 -0.3657Q1.4575 -0.3159 1.4575 -0.2241Q1.4575 -0.1035 1.3859 -0.0446Q1.3144 0.0141 1.1674 0.0141Q1.0981 0.0141 1.0283 0.0009Q0.9584 -0.0122 0.8886 -0.0380V-0.1967Q0.9584 -0.1596 1.0236 -0.1408Q1.0888 -0.1220 1.1494 -0.1220Q1.2109 -0.1220 1.2436 -0.1425Q1.2763 -0.1630 1.2763 -0.2011Q1.2763 -0.2353 1.2541 -0.2539Q1.2319 -0.2724 1.1655 -0.2871L1.0927 -0.3032Q0.9833 -0.3266 0.9328 -0.3779Q0.8823 -0.4291 0.8823 -0.5161Q0.8823 -0.625 0.9526 -0.6835Q1.0229 -0.7421 1.1547 -0.7421Q1.2148 -0.7421 1.2783 -0.7331Q1.3417 -0.7241 1.4096 -0.7060Z';
const ANCHO_LETRAS = 1.5112;
const ALTO_MAYUSCULA = 0.729;

export type OpcionesLogo = { alto: number; tinta?: string; acento?: string; haz?: string; id?: string };

export function medidasLogo(alto: number) {
  const H = alto;
  const r = 0.2 * H;
  const cx = r;
  const cy = H / 2;
  const C = 0.62 * H;
  const escala = C / ALTO_MAYUSCULA;
  const xLetras = cx + r + 0.18 * H;
  const base = cy + C / 2;
  const ra = 0.09 * H;
  const xAcento = xLetras + ANCHO_LETRAS * escala + 0.14 * H + ra;
  const finHaz = cx + 3.6 * H;
  const ancho = Math.max(finHaz, xAcento + ra);
  return { H, r, cx, cy, C, escala, xLetras, base, ra, xAcento, finHaz, ancho };
}

export function logoGrupo(o: OpcionesLogo): string {
  const m = medidasLogo(o.alto);
  const tinta = o.tinta ?? '#111111';
  const acento = o.acento ?? '#d32f2f';
  const haz = o.haz ?? tinta;
  const id = o.id ?? 'haz';
  const f = (n: number) => n.toFixed(2);
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${haz}" stop-opacity="0.22"/><stop offset="1" stop-color="${haz}" stop-opacity="0"/></linearGradient></defs>`
    + `<polygon points="${f(m.cx)},${f(m.cy - 0.05 * m.H)} ${f(m.finHaz)},${f(m.cy - 0.46 * m.H)} ${f(m.finHaz)},${f(m.cy + 0.46 * m.H)} ${f(m.cx)},${f(m.cy + 0.05 * m.H)}" fill="url(#${id})"/>`
    + `<circle cx="${f(m.cx)}" cy="${f(m.cy)}" r="${f(m.r)}" fill="${tinta}"/>`
    + `<path d="${LETRAS}" transform="translate(${f(m.xLetras)} ${f(m.base)}) scale(${f(m.escala)})" fill="${tinta}"/>`
    + `<circle cx="${f(m.xAcento)}" cy="${f(m.base - m.ra)}" r="${f(m.ra)}" fill="${acento}"/>`;
}

export function logoSVG(o: OpcionesLogo): string {
  const m = medidasLogo(o.alto);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${m.ancho.toFixed(1)}" height="${m.H}" viewBox="0 0 ${m.ancho.toFixed(2)} ${m.H}" role="img" aria-label="${MARCA}">${logoGrupo(o)}</svg>`;
}
