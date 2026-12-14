import type { NotaFaro } from './notas';
import { clasificarFuente, dominioDe } from './fuentes';

const CARPETA_TIPO: Record<string, string> = { persona: 'Personas', institucion: 'Instituciones', experto: 'Expertos' };

function nombreArchivo(texto: string): string {
  return String(texto ?? '').replace(/[\\/:*?"<>|#^[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'sin-nombre';
}

function enlace(texto: string): string {
  return `[[${nombreArchivo(texto)}]]`;
}

function yaml(datos: Record<string, unknown>): string {
  const lineas = Object.entries(datos).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.map(x => JSON.stringify(x)).join(', ')}]` : JSON.stringify(v)}`);
  return `---\n${lineas.join('\n')}\n---\n`;
}

export function tituloNota(n: NotaFaro): string {
  return nombreArchivo(`${n.fecha.slice(0, 10)} ${n.tema_principal || dominioDe(n.url) || n.id}`);
}

export function construirBoveda(notas: NotaFaro[], ahora = new Date().toISOString()): Record<string, string> {
  const archivos: Record<string, string> = {};
  const entidades = new Map<string, { tipo: string; notas: string[]; dichos: string[] }>();
  const fuentes = new Map<string, { notas: Set<string>; favor: number; contra: number; sin: number; repite: Set<string> }>();
  const fuente = (d: string) => { if (!fuentes.has(d)) fuentes.set(d, { notas: new Set(), favor: 0, contra: 0, sin: 0, repite: new Set() }); return fuentes.get(d)!; };

  for (const n of notas) {
    const titulo = tituloNota(n);
    const ultima = n.versiones[n.versiones.length - 1];
    const ents = n.analisis.entidades ?? [];
    for (const e of ents) {
      const clave = nombreArchivo(e.nombre);
      if (!entidades.has(clave)) entidades.set(clave, { tipo: e.tipo, notas: [], dichos: [] });
      entidades.get(clave)!.notas.push(titulo);
    }
    const citas = n.analisis.citas ?? [];
    for (const c of citas) {
      const clave = nombreArchivo(c.quien);
      if (!entidades.has(clave)) entidades.set(clave, { tipo: 'persona', notas: [], dichos: [] });
      const ent = entidades.get(clave)!;
      if (!ent.notas.includes(titulo)) ent.notas.push(titulo);
      ent.dichos.push(`- ${n.fecha} · "${c.cita}" · [[${titulo}]] · ${c.confirmada_en.length ? `confirmada en ${c.confirmada_en.length} fuente(s)` : 'solo en esta nota'}`);
    }
    const origen = dominioDe(n.url);
    if (origen) fuente(origen).notas.add(titulo);
    const grupos: [string, typeof n.ideas][] = [
      ['A favor', n.ideas.filter(i => i.estado_evidencia?.includes('A FAVOR'))],
      ['En contra', n.ideas.filter(i => i.estado_evidencia?.includes('EN CONTRA'))],
      ['Sin evidencia', n.ideas.filter(i => !i.estado_evidencia?.includes('A FAVOR') && !i.estado_evidencia?.includes('EN CONTRA'))],
    ];
    for (const i of n.ideas) for (const u of i.fuentes ?? []) {
      const d = dominioDe(u);
      if (!d) continue;
      const f = fuente(d);
      f.notas.add(titulo);
      const e = i.estado_evidencia ?? '';
      if (e.includes('A FAVOR')) f.favor++; else if (e.includes('EN CONTRA')) f.contra++; else f.sin++;
    }
    for (const fam of n.analisis.eco?.familias ?? []) for (const m of fam.miembros) {
      fuente(m).repite.add(fam.origen);
      if (fam.origen.includes('.')) fuente(fam.origen).notas.add(titulo);
    }

    const cuerpo: string[] = [`# ${n.tema_principal || titulo}`, '', n.resumen, ''];
    if (origen) cuerpo.push(`Fuente original: ${enlace(origen)} · ${n.url}`, '');
    if (ents.length) cuerpo.push('## Personas, instituciones y expertos', ...ents.map(e => `- ${enlace(e.nombre)} (${e.tipo})`), '');
    for (const [nombre, lista] of grupos) {
      cuerpo.push(`## ${nombre} (${lista.length})`);
      for (const i of lista) {
        cuerpo.push(`- ${i.enunciado}${i.revisar ? " (confianza baja: necesita revisión humana)" : ""}`);
        if (i.explicacion) cuerpo.push(`  - ${i.explicacion}`);
        const ds = [...new Set((i.fuentes ?? []).map(dominioDe).filter(Boolean))];
        if (ds.length) cuerpo.push(`  - Fuentes: ${ds.map(enlace).join(', ')}`);
      }
      cuerpo.push('');
    }
    const eco = n.analisis.eco;
    if (eco) {
      cuerpo.push('## Eco', `- ${eco.total} citas, ${eco.independientes} fuentes independientes`);
      for (const fam of eco.familias ?? []) cuerpo.push(`- Origen ${fam.origen.includes('.') ? enlace(fam.origen) : fam.origen}: ${fam.miembros.map(enlace).join(', ')}`);
      cuerpo.push('');
    }
    const lg = n.analisis.lenguaje;
    if (lg) cuerpo.push(`## Lenguaje cargado: ${lg.nivel}`, ...(lg.titular ? [`- Titular (${lg.titular.nivel}): "${lg.titular.texto}"`] : []), ...lg.marcas.map(m => `- "${m.cita}": ${m.razon}`), '');
    if (citas.length) cuerpo.push('## Lo que se dijo', ...citas.map(c => `- ${enlace(c.quien)}: "${c.cita}" · ${c.confirmada_en.length ? `confirmada en ${c.confirmada_en.map(dominioDe).map(enlace).join(', ')}` : 'solo en esta nota'}`), '');
    const mem = n.analisis.memoria;
    if (mem?.copia || mem?.texto_huella) cuerpo.push('## Memoria', ...(mem.copia ? [`- Copia: ${mem.copia.url} (${mem.copia.fecha})`] : []), ...(mem.texto_huella ? [`- Huella del texto: ${mem.texto_huella}`] : []), '');
    if (n.analisis.faltante?.length) cuerpo.push('## Lo que falta', ...n.analisis.faltante.map(f => `- ${f.dato} (${enlace(dominioDe(f.fuente))})`), '');
    if (n.versiones.length) cuerpo.push('## Versiones', ...n.versiones.flatMap((v, k) => [
      `- v${k + 1} · ${v.fecha} · ${v.huella}${v.copia ? ` · ${v.copia}` : ''}`,
      ...(v.cambio ? [`  - La nota original cambió: ${Math.round(v.cambio.similitud * 100)}% igual`, ...v.cambio.agregadas.map(o => `    - Se agregó: ${o}`), ...v.cambio.quitadas.map(o => `    - Se quitó: ${o}`)] : []),
    ]), '');

    archivos[`Notas/${titulo}.md`] = yaml({
      tipo: 'nota', id: n.id, analizado: n.fecha, sincronizado: ahora, url: n.url, idioma: n.idioma,
      huella: ultima?.huella, a_favor: grupos[0][1].length, en_contra: grupos[1][1].length, sin_evidencia: grupos[2][1].length,
      tags: ['faro/nota'],
    }) + cuerpo.join('\n');
  }

  for (const [nombre, e] of entidades) {
    archivos[`${CARPETA_TIPO[e.tipo] ?? 'Personas'}/${nombre}.md`] = yaml({ tipo: e.tipo, sincronizado: ahora, notas: e.notas.length, tags: [`faro/${e.tipo}`] })
      + `# ${nombre}\n\n${e.dichos.length ? `## Lo que dijo\n${e.dichos.sort().join('\n')}\n\n` : ''}## Aparece en\n${[...new Set(e.notas)].map(t => `- [[${t}]]`).join('\n')}\n`;
  }

  for (const [d, f] of fuentes) {
    const info = clasificarFuente('https://' + d);
    archivos[`Fuentes/${nombreArchivo(d)}.md`] = yaml({ tipo: 'fuente', clase: info.tipo, pais: info.pais, sincronizado: ahora, a_favor: f.favor, en_contra: f.contra, sin_evidencia: f.sin, tags: ['faro/fuente', `faro/fuente/${info.tipo}`] })
      + `# ${d}\n\n${f.repite.size ? `Repite a: ${[...f.repite].map(o => o.includes('.') ? enlace(o) : o).join(', ')}\n\n` : ''}## Notas\n${[...f.notas].map(t => `- [[${t}]]`).join('\n')}\n`;
  }

  archivos['Faro.md'] = yaml({ tipo: 'indice', sincronizado: ahora, notas: notas.length, tags: ['faro'] })
    + `# Faro\n\nEsta carpeta la escribe y actualiza Faro. No edites estos archivos: se reemplazan en cada sincronización.\n\n## Notas\n${notas.map(n => `- [[${tituloNota(n)}]]`).join('\n')}\n`;
  return archivos;
}
