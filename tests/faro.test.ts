import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compararTextos, plano } from '../src/lib/analisis';
import { clasificarFuente, dominioDe, calcularEco } from '../src/lib/fuentes';
import { huella, sha256 } from '../src/lib/huella';
import { urlPublica, limitar } from '../src/lib/proteccion';
import { normalizarEntidades, slugify } from '../src/lib/notas';

test('plano quita acentos, mayúsculas y puntuación', () => {
  assert.equal(plano('“Hola”, ¿qué TAL?'), 'hola que tal');
});

test('compararTextos marca la oración cambiada y no da falsa alarma con texto igual', () => {
  const a = 'El gobierno anunció hoy un nuevo plan de vivienda para la ciudad. El secretario dijo que costará mil millones de pesos este año. La oposición criticó la medida en el congreso local.';
  const b = a.replace('mil millones de pesos este año', 'dos mil millones de pesos durante el sexenio');
  const c = compararTextos(a, b);
  assert.ok(c.similitud < 0.9);
  assert.equal(c.agregadas.length, 1);
  assert.equal(c.quitadas.length, 1);
  assert.equal(compararTextos(a, a).similitud, 1);
});

test('clasificarFuente reconoce tipo y país', () => {
  assert.deepEqual([clasificarFuente('https://www.gob.mx/x').tipo, clasificarFuente('https://www.gob.mx/x').pais], ['gobierno', 'MX']);
  assert.equal(clasificarFuente('https://www.reuters.com/a').tipo, 'agencia');
  assert.equal(clasificarFuente('https://x.com/a').tipo, 'red_social');
  assert.equal(clasificarFuente('https://www.unam.mx/a').tipo, 'academia');
  assert.equal(dominioDe('https://www.elpais.com/a?b=1'), 'elpais.com');
});

test('calcularEco agrupa medios que repiten a la misma agencia', () => {
  const ev = [
    { url: 'https://a.com/1', contenido: 'Según informó la agencia EFE, el banco subió la tasa.' },
    { url: 'https://b.com/2', contenido: 'De acuerdo con EFE, el banco central subió la tasa hoy.' },
    { url: 'https://c.com/3', contenido: 'Un análisis propio sin agencias.' },
  ];
  const eco = calcularEco(ev, 'https://nota.com/x', ev.map(e => e.url));
  assert.ok(eco.familias.some(f => f.tipo === 'agencia' && f.miembros.length >= 2));
  assert.ok(eco.independientes <= eco.total);
});

test('huella es estable y cambia si cambia el contenido', async () => {
  const base = { url: 'https://a.com', fecha: '2026-12-14T00:00:00Z', resumen: 'r', ideas: [{ enunciado: 'x', estado_evidencia: 'SIN EVIDENCIA', fuentes: [] }] };
  assert.equal(await huella(base), await huella({ ...base }));
  assert.notEqual(await huella(base), await huella({ ...base, resumen: 'otro' }));
  assert.equal((await sha256('faro')).length, 64);
});

test('urlPublica rechaza direcciones privadas y acepta públicas', () => {
  assert.equal(urlPublica('http://localhost:4321'), null);
  assert.equal(urlPublica('http://192.168.1.5/a'), null);
  assert.equal(urlPublica('ftp://a.com'), null);
  assert.equal(urlPublica('https://user:pw@a.com'), null);
  assert.equal(urlPublica('https://www.unotv.com/nota'), 'https://www.unotv.com/nota');
});

test('limitar corta después del máximo', () => {
  const clave = 'prueba-' + Date.now();
  for (let i = 0; i < 3; i++) assert.equal(limitar(clave, 3, 60000).ok, true);
  const r = limitar(clave, 3, 60000);
  assert.equal(r.ok, false);
  assert.ok(r.reintentar > 0);
});

test('normalizarEntidades limpia tipos y duplicados', () => {
  const e = normalizarEntidades([{ nombre: 'INE', tipo: 'institucion' }, { nombre: 'INE', tipo: 'institucion' }, 'Claudia Sheinbaum', { nombre: 'Ana', tipo: 'raro' }]);
  assert.equal(e.filter(x => x.nombre === 'INE').length, 1);
  assert.ok(e.every(x => ['persona', 'institucion', 'experto'].includes(x.tipo)));
  assert.equal(slugify('Guadalupe Taddei'), 'guadalupe-taddei');
});

test('parecido empareja afirmaciones redactadas distinto', async () => {
  const { parecido } = await import('../src/lib/parecido');
  assert.ok(parecido('El Banco de México mantuvo la tasa de interés en 7 por ciento', 'Banxico mantuvo la tasa de interés en 7 por ciento este jueves') >= 0.6);
  assert.ok(parecido('La inflación bajó en noviembre', 'El presidente viajó a Europa') < 0.3);
});

test('soberania cuenta fuentes nacionales y detecta quien alimenta a quien', async () => {
  const { calcularSoberania, flujosInformativos, agenciasEnTexto } = await import('../src/lib/fuentes');
  const nota = { id: 'x', url: 'https://www.unotv.com/a', ideas: [{ fuentes: ['https://www.eluniversal.com.mx/1', 'https://www.milenio.com/2', 'https://elpais.com/3'] }],
    analisis: { eco: { total: 3, independientes: 2, repetidos: [], copias: [], agencias_citadas: ['EFE'], familias: [{ origen: 'EFE', tipo: 'agencia' as const, miembros: ['eluniversal.com.mx', 'milenio.com'] }] }, agencias_nota: ['AFP'] } };
  const s = calcularSoberania(nota);
  assert.equal(s.pais_nota, 'MX');
  assert.equal(s.nacionales, 2);
  assert.equal(s.extranjeras, 1);
  assert.equal(s.dependencias[0].pais_origen, 'ES');
  const f = flujosInformativos([nota]);
  assert.ok(f.some(x => x.origen === 'AFP' && x.receptores[0].dominio === 'unotv.com'));
  assert.deepEqual(agenciasEnTexto('Con información de AFP y Reuters.'), ['Reuters', 'AFP']);
});

test('ediciones por pais: Infobae Mexico cuenta como Mexico', async () => {
  const { clasificarFuente } = await import('../src/lib/fuentes');
  assert.equal(clasificarFuente('https://www.infobae.com/mexico/2026/12/13/nota/').pais, 'MX');
  assert.equal(clasificarFuente('https://www.infobae.com/america/2026/12/13/nota/').pais, 'AR');
  assert.equal(clasificarFuente('https://elpais.com/mexico/2026-12-14/x.html').pais, 'MX');
  assert.equal(clasificarFuente('https://elpais.com/internacional/x.html').pais, 'ES');
});

test('historias: agrupa por historia y elige candidatas por personas y tema', async () => {
  const { agruparHistorias, candidatas } = await import('../src/lib/historias');
  const base = (id: string, fecha: string, extra: any = {}) => ({ id, url: 'https://x.mx/' + id, fecha, resumen: 'r', tema_principal: 'Acuerdo comercial Mexico Estados Unidos', ideas: [], idioma: 'es', analisis: { entidades: [{ nombre: 'Claudia Sheinbaum', tipo: 'persona' as const }], ...extra }, versiones: [], origen: 'servidor' as const });
  const a = base('a', '2026-12-13T10:00:00Z');
  const b = base('b', '2026-12-14T10:00:00Z', { historia: { id: 'a', anterior: 'a', estado: 'avanza', fecha: '2026-12-14T10:00:00Z' } });
  const c = { ...base('c', '2026-12-14T11:00:00Z'), tema_principal: 'Lluvias en Brasil', analisis: { entidades: [] } };
  const h = agruparHistorias([b, a, c] as any);
  assert.equal(h[0].id, 'a');
  assert.deepEqual(h[0].notas.map(n => n.id), ['a', 'b']);
  const nueva = { id: 'd', fecha: '2026-12-15T10:00:00Z', tema: 'Acuerdo comercial Mexico Estados Unidos en el G20', resumen: 'x', idioma: 'en', entidades: [{ nombre: 'Claudia Sheinbaum', tipo: 'persona' as const }] };
  const cand = candidatas(nueva, [a, b, c] as any);
  assert.ok(cand.some(n => n.id === 'a') && cand.some(n => n.id === 'b'));
  assert.ok(!cand.some(n => n.id === 'c'));
});

test('fuentes: un canal de video cuenta como una sola fuente y no se repiten links', async () => {
  const { claveFuente, fuentesUnicas } = await import('../src/lib/fuentes');
  const urls = ['https://www.youtube.com/watch?v=a1', 'https://www.youtube.com/watch?v=b2', 'https://www.youtube.com/watch?v=a1#t=3', 'https://www.youtube.com/@canal/videos', 'https://www.inegi.org.mx/x'];
  const unicas = fuentesUnicas(urls);
  assert.equal(unicas.length, 4);
  assert.equal(new Set(unicas.map(claveFuente)).size, 3);
});

test('balance: frase clara para empate, a favor y en contra', async () => {
  const { fraseBalance } = await import('../src/lib/tarjeta');
  const tx = { empate: 'Empate', favor: 'Se inclina a favor por {n}', contra: 'Se inclina en contra por {n}', de: 'de {t} afirmaciones', etqFavor: 'a favor', etqContra: 'en contra' };
  assert.equal(fraseBalance({ favor: 1, contra: 1, sin: 0 }, tx), 'Empate: 1 a favor, 1 en contra');
  assert.equal(fraseBalance({ favor: 3, contra: 2, sin: 1 }, tx), 'Se inclina a favor por 1 de 6 afirmaciones');
  assert.equal(fraseBalance({ favor: 0, contra: 2, sin: 1 }, tx), 'Se inclina en contra por 2 de 3 afirmaciones');
});

test('tarjeta: minimo una afirmacion de cada estado y orden por cantidad', async () => {
  const { agruparParaTarjeta } = await import('../src/lib/tarjeta');
  const i = (e: string) => ({ estado_evidencia: e });
  const grupos = agruparParaTarjeta([i('EN CONTRA'), i('CON EVIDENCIA A FAVOR'), i('CON EVIDENCIA A FAVOR'), i('SIN EVIDENCIA'), i('CON EVIDENCIA A FAVOR')], 1, 3);
  assert.deepEqual(grupos.map(g => g.k), ['favor', 'contra', 'sin']);
  assert.deepEqual(grupos.map(g => g.mostradas.length), [1, 1, 1]);
  assert.equal(grupos[0].resto, 2);
});

test('sellos: solo los que aplican, en orden y con numero', async () => {
  const { calcularSellos, visibles } = await import('../src/lib/sellos.ts');
  const nota: any = { id: 'x', url: '', fecha: '', resumen: '', ideas: [{ falta: [{ dato: 'a', fuente: 'b' }] }, { fuente_interesada: true }], analisis: { eco: { total: 5, independientes: 1 } }, versiones: [{ titular: 'A' }, { titular: 'B' }], origen: 'archivo' };
  const s = calcularSellos(nota, 'es');
  assert.deepEqual(s.map(x => x.clave), ['falta', 'eco', 'interesada', 'titular', 'versiones']);
  assert.equal(s[1].numero, '5→1');
  assert.equal(calcularSellos({ ...nota, ideas: [], analisis: {}, versiones: [] }, 'es').length, 0);
  assert.deepEqual(visibles([1, 2, 3, 4, 5, 6, 7], 5), { mostrar: [1, 2, 3, 4], resto: 3 });
});

test('origen publico: nunca localhost detras de Vercel', async () => {
  const { origenPublico } = await import('../src/lib/origen.ts');
  const req = new Request('https://localhost/es', { headers: { 'x-forwarded-host': 'faro-sooty.vercel.app', 'x-forwarded-proto': 'https' } });
  assert.equal(origenPublico(req, new URL('https://localhost/es')), 'https://faro-sooty.vercel.app');
  assert.equal(origenPublico(new Request('http://localhost:4321/'), new URL('http://localhost:4321/')), 'http://localhost:4321');
});

test('grafo: direccion en el octante, unitaria y estable', async () => {
  const { direccion } = await import('../src/lib/grafo-geo.ts');
  const a = direccion(3, 0, 0, 'n-1'), b = direccion(3, 0, 0, 'n-1'), z = direccion(0, 0, 0, 'n-2');
  assert.deepEqual(a, b);
  assert.ok(Math.abs(Math.hypot(...a) - 1) < 1e-9);
  assert.ok(a[0] > a[1] && a[0] > a[2] && a.every(v => v > 0));
  assert.ok(z[1] > z[0] && z[1] > z[2]);
});

test('red: historias solo con 2 o mas notas y afirmaciones con estado', async () => {
  const { datosRed } = await import('../src/lib/grafo.ts');
  const base: any = (id: string, h: string, est: string) => ({ id, url: '', fecha: '2026-12-01', resumen: '', tema_principal: id, ideas: [{ enunciado: 'x', estado_evidencia: est, fuentes: ['https://a.com/1', 'https://a.com/1'] }], analisis: h ? { historia: { id: h } } : {}, versiones: [], origen: 'archivo' });
  const r = datosRed([base('a', 'h1', 'EVIDENCIA A FAVOR'), base('b', 'h1', 'EVIDENCIA EN CONTRA'), base('c', 'h2', 'SIN EVIDENCIA')], 'es');
  assert.equal(r.historias.length, 1);
  assert.deepEqual(r.historias[0].n.sort(), ['a', 'b']);
  assert.deepEqual(r.notas.map(n => n.a[0].e), ['favor', 'contra', 'sin']);
  assert.equal(r.notas[0].a[0].fu.length, 1);
});

test('texto minimo: una frase completa basta, palabras sueltas no', async () => {
  const { textoSuficiente } = await import('../src/lib/texto-minimo.ts');
  assert.equal(textoSuficiente('Leí que si me quitan la matriz no puedo tener relaciones sexuales en 3 meses'), true);
  assert.equal(textoSuficiente('perros Condesa'), false);
  assert.equal(textoSuficiente('1 2 3 4 5 6 7 8 9 10 11 12'), false);
});
