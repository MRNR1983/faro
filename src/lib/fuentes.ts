export type TipoFuente = 'gobierno' | 'agencia' | 'medio' | 'academia' | 'red_social' | 'otro' | 'sin_dato';

export type InfoFuente = { dominio: string; tipo: TipoFuente; pais: string };

const AGENCIAS = ['reuters.com', 'apnews.com', 'ap.org', 'afp.com', 'efe.com', 'agenciaefe.es', 'europapress.es', 'dpa.com', 'xinhuanet.com', 'news.cn', 'tass.com', 'tass.ru', 'ria.ru', 'ansa.it', 'ansalatina.com', 'notimex.gob.mx', 'agenciabrasil.ebc.com.br', 'telam.com.ar', 'colprensa.co', 'thecanadianpress.com', 'cp24.com', 'bloomberg.com', 'bnnbloomberg.ca', 'sputniknews.com', 'prensa-latina.cu', 'aa.com.tr', 'kyodonews.net', 'yna.co.kr'];

const REDES = ['x.com', 'twitter.com', 'facebook.com', 'instagram.com', 'youtube.com', 'youtu.be', 'tiktok.com', 't.me', 'telegram.org', 'threads.net', 'linkedin.com', 'reddit.com', 'bsky.app', 'vk.com', 'whatsapp.com'];

const MEDIOS: Record<string, string> = {
  'eluniversal.com.mx': 'MX', 'milenio.com': 'MX', 'jornada.com.mx': 'MX', 'reforma.com': 'MX', 'elfinanciero.com.mx': 'MX', 'eleconomista.com.mx': 'MX', 'proceso.com.mx': 'MX', 'animalpolitico.com': 'MX', 'grupoanimal.mx': 'MX', 'excelsior.com.mx': 'MX', 'infobae.com': 'AR', 'sdpnoticias.com': 'MX', 'latinus.us': 'MX', 'nmas.com.mx': 'MX', 'unotv.com': 'MX', 'abcnoticias.mx': 'MX', 'elimparcial.com': 'MX', 'forbes.com.mx': 'MX', 'expansion.mx': 'MX', 'publimetro.com.mx': 'MX', 'vanguardia.com.mx': 'MX', 'heraldodemexico.com.mx': 'MX', 'elsoldemexico.com.mx': 'MX', 'aristeguinoticias.com': 'MX', 'sinembargo.mx': 'MX', 'eldiariodechihuahua.mx': 'MX',
  'globo.com': 'BR', 'g1.globo.com': 'BR', 'folha.uol.com.br': 'BR', 'uol.com.br': 'BR', 'estadao.com.br': 'BR', 'cnnbrasil.com.br': 'BR', 'jb.com.br': 'BR', 'metropoles.com': 'BR', 'brasildefato.com.br': 'BR', 'exame.com': 'BR', 'valor.globo.com': 'BR', 'poder360.com.br': 'BR', 'istoe.com.br': 'BR', 'jovempan.com.br': 'BR', 'sbtnews.sbt.com.br': 'BR', 'folhape.com.br': 'BR', 'tvtnews.com.br': 'BR', 'sul21.com.br': 'BR', 'timesbrasil.com.br': 'BR', 'congressoemfoco.com.br': 'BR',
  'eltiempo.com': 'CO', 'elespectador.com': 'CO', 'semana.com': 'CO', 'larepublica.co': 'CO', 'portafolio.co': 'CO', 'noticiasrcn.com': 'CO', 'noticiascaracol.com': 'CO', 'lasillavacia.com': 'CO', 'cambiocolombia.com': 'CO', 'elcolombiano.com': 'CO', 'elheraldo.co': 'CO', 'lafm.com.co': 'CO', 'forbes.co': 'CO', 'valoraanalitik.com': 'CO', 'publimetro.co': 'CO', 'rtvcnoticias.com': 'CO',
  'clarin.com': 'AR', 'lanacion.com.ar': 'AR', 'pagina12.com.ar': 'AR', 'perfil.com': 'AR', 'ambito.com': 'AR', 'cronista.com': 'AR', 'tn.com.ar': 'AR', 'tiempoar.com.ar': 'AR', 'elancasti.com.ar': 'AR', 'minutouno.com': 'AR', 'derechadiario.com.ar': 'AR', 'diariodecuyo.com.ar': 'AR', 'ellitoral.com': 'AR',
  'elpais.com': 'ES', 'elmundo.es': 'ES', 'abc.es': 'ES', 'lavanguardia.com': 'ES', 'elconfidencial.com': 'ES', 'eldiario.es': 'ES', 'elespanol.com': 'ES', 'publico.es': 'ES', 'larazon.es': 'ES', 'rtve.es': 'ES', 'eldebate.com': 'ES', 'elperiodico.com': 'ES', 'diarimes.com': 'ES', 'articulo14.es': 'ES', '20minutos.es': 'ES', 'cadenaser.com': 'ES',
  'cbc.ca': 'CA', 'ctvnews.ca': 'CA', 'globalnews.ca': 'CA', 'theglobeandmail.com': 'CA', 'nationalpost.com': 'CA', 'thestar.com': 'CA', 'lapresse.ca': 'CA', 'ledevoir.com': 'CA', 'advisor.ca': 'CA', 'investmentexecutive.com': 'CA', 'moneysense.ca': 'CA', 'castanet.net': 'CA', 'storeys.com': 'CA', 'nationalobserver.com': 'CA', 'narcity.com': 'CA',
  'nytimes.com': 'US', 'washingtonpost.com': 'US', 'wsj.com': 'US', 'cnn.com': 'US', 'cnnespanol.cnn.com': 'US', 'foxnews.com': 'US', 'nbcnews.com': 'US', 'cbsnews.com': 'US', 'abcnews.go.com': 'US', 'npr.org': 'US', 'politico.com': 'US', 'axios.com': 'US', 'telemundo.com': 'US', 'univision.com': 'US', 'bloomberglinea.com': 'US',
  'bbc.com': 'GB', 'bbc.co.uk': 'GB', 'theguardian.com': 'GB', 'ft.com': 'GB', 'economist.com': 'GB', 'independent.co.uk': 'GB',
  'reuters.com': 'GB', 'apnews.com': 'US', 'ap.org': 'US', 'afp.com': 'FR', 'efe.com': 'ES', 'agenciaefe.es': 'ES', 'europapress.es': 'ES', 'dpa.com': 'DE', 'xinhuanet.com': 'CN', 'news.cn': 'CN', 'tass.com': 'RU', 'ansa.it': 'IT', 'ansalatina.com': 'IT', 'bloomberg.com': 'US', 'sputniknews.com': 'RU', 'kyodonews.net': 'JP', 'thecanadianpress.com': 'CA',
  'dw.com': 'DE', 'france24.com': 'FR', 'lemonde.fr': 'FR', 'rfi.fr': 'FR', 'euronews.com': 'FR', 'aljazeera.com': 'QA', 'rt.com': 'RU', 'telesurtv.net': 'VE', 'emol.com': 'CL', 'latercera.com': 'CL', 'elobservador.com.uy': 'UY', 'primicias.ec': 'EC', 'correodelsur.com': 'BO', 'ultimahora.com': 'PY', 'mercopress.com': 'UY', 'lexis.com.ec': 'EC', 'prensa.com': 'PA', 'eldinero.com.do': 'DO',
};

const ACADEMIA_SUFIJOS = ['.edu', '.ac.uk', '.edu.mx', '.edu.br', '.edu.co', '.edu.ar', '.edu.es', '.ac.jp'];
const ACADEMIA = ['unam.mx', 'wikipedia.org', 'scielo.org', 'nature.com', 'sciencedirect.com', 'jstor.org', 'cepal.org', 'oecd.org', 'imf.org', 'worldbank.org', 'un.org', 'who.int', 'ilo.org', 'bis.org', 'iadb.org', 'ipea.gov.br'];

const TLD_PAIS: Record<string, string> = {
  mx: 'MX', br: 'BR', co: 'CO', ar: 'AR', es: 'ES', ca: 'CA', cl: 'CL', pe: 'PE', uy: 'UY', py: 'PY', bo: 'BO', ec: 'EC', ve: 'VE', cu: 'CU', gt: 'GT', hn: 'HN', sv: 'SV', ni: 'NI', cr: 'CR', pa: 'PA', do: 'DO', pr: 'PR', uk: 'GB', fr: 'FR', de: 'DE', it: 'IT', pt: 'PT', ru: 'RU', cn: 'CN', jp: 'JP', in: 'IN', au: 'AU', us: 'US', ch: 'CH', nl: 'NL', be: 'BE', se: 'SE', tr: 'TR', il: 'IL', za: 'ZA', kr: 'KR', ua: 'UA', qa: 'QA',
};

const CON_EDICIONES = ['infobae.com', 'elpais.com', 'as.com', 'marca.com', 'cnnespanol.cnn.com', 'bbc.com', 'huffingtonpost.es', 'forbes.com', 'larazon.es'];
const EDICIONES: Record<string, string> = {
  mexico: 'MX', mx: 'MX', colombia: 'CO', argentina: 'AR', peru: 'PE', chile: 'CL', espana: 'ES', venezuela: 'VE', uruguay: 'UY', paraguay: 'PY', bolivia: 'BO', ecuador: 'EC', 'estados-unidos': 'US', eeuu: 'US', usa: 'US', 'us-es': 'US', brasil: 'BR', brazil: 'BR', 'centroamerica': 'sin_dato',
};

export function edicionPais(url: string): string | undefined {
  try {
    const u = new URL(url);
    const dominio = u.hostname.replace(/^www\./, '').toLowerCase();
    if (!CON_EDICIONES.some(d => dominio === d || dominio.endsWith('.' + d))) return undefined;
    const tramos = u.pathname.toLowerCase().split('/').filter(Boolean).slice(0, 2);
    for (const t of tramos) { const p = EDICIONES[t]; if (p && p !== 'sin_dato') return p; }
  } catch {}
  return undefined;
}

export function dominioDe(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; }
}

function coincide(dominio: string, lista: string[]): boolean {
  return lista.some(d => dominio === d || dominio.endsWith('.' + d));
}

function medioPais(dominio: string): string | undefined {
  const exacto = Object.keys(MEDIOS).filter(d => dominio === d || dominio.endsWith('.' + d)).sort((a, b) => b.length - a.length)[0];
  return exacto ? MEDIOS[exacto] : undefined;
}

function paisPorTLD(dominio: string): string {
  const partes = dominio.split('.');
  const tld = partes[partes.length - 1];
  if (tld === 'gov' || tld === 'mil') return 'US';
  return TLD_PAIS[tld] ?? 'sin_dato';
}

export function clasificarFuente(url: string): InfoFuente {
  const dominio = dominioDe(url);
  if (!dominio) return { dominio: '', tipo: 'sin_dato', pais: 'sin_dato' };
  const medio = medioPais(dominio);
  const esGobierno = /(^|\.)(gob|gov|gouv|gobierno|go)\.[a-z]{2}$/.test(dominio) || /\.(gov|mil)$/.test(dominio) || /(^|\.)gc\.ca$/.test(dominio) || dominio === 'canada.ca' || /(^|\.)gub\.uy$/.test(dominio) || /(^|\.)bankofcanada\.ca$/.test(dominio) || /(^|\.)(banxico\.org\.mx|bcb\.gov\.br|bcra\.gob\.ar|ibge\.gov\.br|inegi\.org\.mx|lamoncloa\.gob\.es|scjn\.gob\.mx)$/.test(dominio);
  let tipo: TipoFuente = 'sin_dato';
  if (coincide(dominio, AGENCIAS)) tipo = 'agencia';
  else if (esGobierno) tipo = 'gobierno';
  else if (coincide(dominio, REDES)) tipo = 'red_social';
  else if (ACADEMIA_SUFIJOS.some(s => dominio.endsWith(s)) || coincide(dominio, ACADEMIA)) tipo = 'academia';
  else if (medio) tipo = 'medio';
  const pais = edicionPais(url) ?? medio ?? paisPorTLD(dominio);
  return { dominio, tipo, pais };
}

export type FamiliaEco = { origen: string; tipo: 'agencia' | 'copia'; miembros: string[] };

export type Eco = {
  total: number;
  independientes: number;
  repetidos: { dominio: string; veces: number }[];
  copias: { a: string; b: string; frase: string }[];
  agencias_citadas: string[];
  familias: FamiliaEco[];
};

const AGENCIAS_TEXTO: [RegExp, string][] = [
  [/\(EFE\)|\bEFE\b/, 'EFE'], [/\bReuters\b/, 'Reuters'], [/\(AFP\)|\bAFP\b/, 'AFP'], [/\(AP\)|\bAssociated Press\b/, 'AP'], [/\bEuropa Press\b/, 'Europa Press'], [/\bXinhua\b/, 'Xinhua'], [/\bTASS\b/, 'TASS'], [/\bANSA\b/, 'ANSA'], [/\bAgência Brasil\b/, 'Agência Brasil'], [/\bThe Canadian Press\b/, 'The Canadian Press'], [/\bBloomberg\b/, 'Bloomberg'], [/\bdpa\b/, 'dpa'],
];

function palabras(t: string): string[] {
  return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
}

function fraseComun(a: string, b: string, n = 12): string | null {
  const pa = palabras(a); const pb = palabras(b);
  if (pa.length < n || pb.length < n) return null;
  const set = new Set<string>();
  for (let i = 0; i + n <= pa.length; i++) set.add(pa.slice(i, i + n).join(' '));
  for (let i = 0; i + n <= pb.length; i++) { const f = pb.slice(i, i + n).join(' '); if (set.has(f)) return f; }
  return null;
}

const PLATAFORMAS: Record<string, string> = { 'youtube.com': 'youtube.com', 'm.youtube.com': 'youtube.com', 'youtu.be': 'youtube.com', 'x.com': 'x.com', 'twitter.com': 'x.com', 'facebook.com': 'facebook.com', 'm.facebook.com': 'facebook.com', 'instagram.com': 'instagram.com', 'tiktok.com': 'tiktok.com', 'threads.net': 'threads.net', 't.me': 't.me' };

export function claveFuente(url: string): string {
  const d = dominioDe(url);
  const plataforma = PLATAFORMAS[d];
  if (!plataforma) return d;
  try {
    const partes = new URL(url).pathname.split('/').filter(Boolean);
    const canal = plataforma === 'youtube.com'
      ? (partes[0]?.startsWith('@') ? partes[0] : ['channel', 'c', 'user'].includes(partes[0] ?? '') ? partes[1] : '')
      : (partes[0] && !['watch', 'share', 'status', 'p', 'reel', 'video', 'videos', 'posts', 'i'].includes(partes[0]) ? partes[0] : '');
    return canal ? `${plataforma}/${canal.toLowerCase()}` : plataforma;
  } catch { return plataforma; }
}

export function fuentesUnicas(urls: string[]): string[] {
  const vistos = new Set<string>();
  return urls.filter(u => { const k = u.replace(/#.*$/, '').replace(/([?&])utm_[^&]*&?/g, '$1').replace(/[?&]$/, '').replace(/\/$/, ''); if (!dominioDe(u) || vistos.has(k)) return false; vistos.add(k); return true; });
}

export function calcularEco(evidencia: { url: string; contenido: string }[], urlNota: string, citadas: string[]): Eco {
  const propio = dominioDe(urlNota);
  const usadas = evidencia.filter(e => citadas.includes(e.url));
  const base = usadas.length ? usadas : evidencia;
  const conteo = new Map<string, number>();
  for (const e of base) { const d = dominioDe(e.url); if (d) conteo.set(d, (conteo.get(d) ?? 0) + 1); }
  for (const u of citadas) { const d = dominioDe(u); if (d && !base.some(e => e.url === u)) conteo.set(d, (conteo.get(d) ?? 0) + 1); }
  const dominios = [...conteo.keys()].filter(d => d !== propio);

  const copias: Eco['copias'] = [];
  const padre = new Map<string, string>();
  const raiz = (d: string): string => { const p = padre.get(d) ?? d; if (p === d) return d; const r = raiz(p); padre.set(d, r); return r; };
  for (let i = 0; i < base.length; i++) for (let j = i + 1; j < base.length; j++) {
    const da = dominioDe(base[i].url), db = dominioDe(base[j].url);
    if (!da || !db || da === db) continue;
    const f = fraseComun(base[i].contenido, base[j].contenido);
    if (f) { copias.push({ a: da, b: db, frase: f }); padre.set(raiz(db), raiz(da)); }
  }

  const porAgencia = new Map<string, Set<string>>();
  for (const e of base) {
    const d = dominioDe(e.url);
    if (!d || d === propio) continue;
    for (const [re, nombre] of AGENCIAS_TEXTO) if (re.test(e.contenido)) {
      if (!porAgencia.has(nombre)) porAgencia.set(nombre, new Set());
      porAgencia.get(nombre)!.add(d);
    }
  }

  const familias: FamiliaEco[] = [];
  const asignados = new Set<string>();
  for (const [nombre, set] of [...porAgencia.entries()].sort((a, b) => b[1].size - a[1].size)) {
    const miembros = [...set].filter(d => !asignados.has(d));
    if (miembros.length < 2) continue;
    miembros.forEach(d => asignados.add(d));
    familias.push({ origen: nombre, tipo: 'agencia', miembros });
  }
  const grupos = new Map<string, string[]>();
  for (const d of dominios) { if (asignados.has(d) || !padre.has(d) && ![...padre.values()].includes(d)) continue; const r = raiz(d); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r)!.push(d); }
  for (const [r, miembros] of grupos) {
    if (miembros.length < 2) continue;
    const origen = miembros.find(m => { const t = clasificarFuente('https://' + m).tipo; return t === 'agencia' || t === 'gobierno'; }) ?? r;
    miembros.forEach(d => asignados.add(d));
    familias.push({ origen, tipo: 'copia', miembros: miembros.filter(m => m !== origen) });
  }

  const unicas = fuentesUnicas(citadas.length ? citadas : base.map(e => e.url));
  const medios = [...new Set(unicas.filter(u => dominioDe(u) !== propio).map(claveFuente))];
  const enFamilia = (clave: string) => familias.findIndex(f => [f.origen, ...f.miembros].includes(clave.split('/')[0]));
  const familiasUsadas = new Set(medios.map(enFamilia).filter(i => i >= 0));
  const sueltos = medios.filter(m => enFamilia(m) < 0).length;
  return {
    total: unicas.length,
    independientes: sueltos + familiasUsadas.size,
    repetidos: [...conteo.entries()].filter(([, v]) => v > 1).map(([dominio, veces]) => ({ dominio, veces })),
    copias: copias.slice(0, 8),
    agencias_citadas: [...porAgencia.keys()],
    familias,
  };
}

type NotaMinima = { id: string; url: string; ideas: { estado_evidencia?: string; fuentes?: string[] }[] };

export type ResumenFuente = InfoFuente & { citas: number; favor: number; contra: number; sin: number; notas: string[]; origen: string[] };

export function agruparFuentes(notas: NotaMinima[]): ResumenFuente[] {
  const mapa = new Map<string, ResumenFuente>();
  const tomar = (url: string) => {
    const info = clasificarFuente(url);
    if (!info.dominio) return null;
    let f = mapa.get(info.dominio);
    if (!f) { f = { ...info, citas: 0, favor: 0, contra: 0, sin: 0, notas: [], origen: [] }; mapa.set(info.dominio, f); }
    return f;
  };
  for (const n of notas) {
    const o = tomar(n.url);
    if (o && !o.origen.includes(n.id)) o.origen.push(n.id);
    for (const i of n.ideas ?? []) for (const u of i.fuentes ?? []) {
      const f = tomar(u);
      if (!f) continue;
      f.citas += 1;
      const e = i.estado_evidencia ?? '';
      if (e.includes('A FAVOR')) f.favor += 1; else if (e.includes('EN CONTRA')) f.contra += 1; else f.sin += 1;
      if (!f.notas.includes(n.id)) f.notas.push(n.id);
    }
  }
  return [...mapa.values()].sort((a, b) => (b.citas + b.origen.length) - (a.citas + a.origen.length) || a.dominio.localeCompare(b.dominio));
}

export const AGENCIA_PAIS: Record<string, string> = {
  'EFE': 'ES', 'Reuters': 'GB', 'AFP': 'FR', 'AP': 'US', 'Europa Press': 'ES', 'Xinhua': 'CN', 'TASS': 'RU', 'ANSA': 'IT', 'Agência Brasil': 'BR', 'The Canadian Press': 'CA', 'Bloomberg': 'US', 'dpa': 'DE',
};

export function agenciasEnTexto(texto: string): string[] {
  return AGENCIAS_TEXTO.filter(([re]) => re.test(String(texto ?? ''))).map(([, nombre]) => nombre);
}

export type Dependencia = { origen: string; pais_origen: string; receptores: { dominio: string; pais: string }[] };

export type Soberania = {
  pais_nota: string;
  total: number;
  nacionales: number;
  extranjeras: number;
  sin_pais: number;
  por_pais: { pais: string; n: number }[];
  dependencias: Dependencia[];
  agencias_nota: { nombre: string; pais: string }[];
};

const paisDeOrigen = (origen: string) => AGENCIA_PAIS[origen] ?? clasificarFuente('https://' + origen).pais;

export function calcularSoberania(nota: { url: string; ideas: { fuentes?: string[] }[]; analisis?: { eco?: Eco; agencias_nota?: string[] } }): Soberania {
  const propio = clasificarFuente(nota.url);
  const pais_nota = propio.pais;
  const dominios = new Map<string, string>();
  for (const i of nota.ideas ?? []) for (const u of i.fuentes ?? []) {
    const f = clasificarFuente(u);
    if (f.dominio && f.dominio !== propio.dominio) dominios.set(f.dominio, f.pais);
  }
  const conteo = new Map<string, number>();
  let nacionales = 0, extranjeras = 0, sin_pais = 0;
  for (const pais of dominios.values()) {
    if (pais === 'sin_dato') { sin_pais++; continue; }
    conteo.set(pais, (conteo.get(pais) ?? 0) + 1);
    if (pais_nota !== 'sin_dato' && pais === pais_nota) nacionales++; else extranjeras++;
  }
  const dependencias: Dependencia[] = (nota.analisis?.eco?.familias ?? []).map(f => {
    const pais_origen = paisDeOrigen(f.origen);
    const receptores = f.miembros.map(m => ({ dominio: m, pais: clasificarFuente('https://' + m).pais }));
    return { origen: f.origen, pais_origen, receptores };
  }).filter(d => d.pais_origen !== 'sin_dato' && d.receptores.some(r => r.pais !== d.pais_origen));
  const agencias_nota = (nota.analisis?.agencias_nota ?? []).map(nombre => ({ nombre, pais: AGENCIA_PAIS[nombre] ?? 'sin_dato' }));
  return {
    pais_nota, total: dominios.size, nacionales, extranjeras, sin_pais,
    por_pais: [...conteo.entries()].map(([pais, n]) => ({ pais, n })).sort((a, b) => b.n - a.n),
    dependencias, agencias_nota,
  };
}

export type FlujoInformativo = { origen: string; pais_origen: string; receptores: { dominio: string; pais: string; notas: number }[]; notas: string[] };

export function flujosInformativos(notas: { id: string; url: string; ideas: { fuentes?: string[] }[]; analisis?: { eco?: Eco; agencias_nota?: string[] } }[]): FlujoInformativo[] {
  const mapa = new Map<string, FlujoInformativo>();
  for (const n of notas) {
    const s = calcularSoberania(n);
    const entradas: Dependencia[] = [...s.dependencias];
    const propio = clasificarFuente(n.url);
    for (const a of s.agencias_nota) if (a.pais !== propio.pais && propio.dominio) entradas.push({ origen: a.nombre, pais_origen: a.pais, receptores: [{ dominio: propio.dominio, pais: propio.pais }] });
    for (const d of entradas) {
      let f = mapa.get(d.origen);
      if (!f) { f = { origen: d.origen, pais_origen: d.pais_origen, receptores: [], notas: [] }; mapa.set(d.origen, f); }
      if (!f.notas.includes(n.id)) f.notas.push(n.id);
      for (const r of d.receptores) {
        if (r.pais === d.pais_origen) continue;
        const ya = f.receptores.find(x => x.dominio === r.dominio);
        if (ya) ya.notas++; else f.receptores.push({ ...r, notas: 1 });
      }
    }
  }
  return [...mapa.values()].filter(f => f.receptores.length).sort((a, b) => b.receptores.length - a.receptores.length);
}
