type Af = { t: string; e: 'favor' | 'contra' | 'sin'; q: string; fu: string[]; fa: string[] };
type NotaR = { id: string; t: string; h: string; p: string[]; a: Af[] };
type HistR = { id: string; t: string; n: string[] };
type Paso = { k: 'todo' } | { k: 'historia'; id: string } | { k: 'persona'; id: string } | { k: 'nota'; id: string };
type Nodo = { id: string; k: 'h' | 'n' | 'p' | 'a' | 'f'; t: string; x: number; y: number; r: number; color: string; ref: string; idx?: number; ox?: number; oy?: number };
type Arista = { a: string; b: string; fuerte?: boolean };

export function iniciarRed(o: { lienzo: HTMLCanvasElement; ruta: HTMLElement; info: HTMLElement; datos: { notas: NotaR[]; historias: HistR[] }; dict: Record<string, string>; base: string; colores: Record<string, string>; texto: Record<string, string> }) {
  const { lienzo, ruta, info, datos, dict, base, colores: C, texto: TX } = o;
  const g = lienzo.getContext('2d')!;
  const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
  const dominio = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  const porId = new Map(datos.notas.map(n => [n.id, n]));
  const enHistoria = new Set(datos.historias.flatMap(h => h.n));
  const dominante = (n: NotaR) => { const f = n.a.filter(a => a.e === 'favor').length, c = n.a.filter(a => a.e === 'contra').length, s = n.a.length - f - c; return f > c && f >= s ? 'favor' : c > f && c >= s ? 'contra' : 'sin'; };
  let W = 0, H = 0, dpr = 1, zoom = 1, px = 0, py = 0, nodos: Nodo[] = [], aristas: Arista[] = [], sel: Nodo | null = null, anim = 1, origen: [number, number] = [0, 0];
  const pila: Paso[] = [{ k: 'todo' }];
  let filtroPersona = '';

  const medir = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = lienzo.clientWidth; H = Math.round(Math.min(W, 640) * 0.95); lienzo.style.height = H + 'px'; lienzo.width = W * dpr; lienzo.height = H * dpr; };
  const anillo = (items: Omit<Nodo, 'x' | 'y'>[], radio: number, desfase = 0) => items.map((n, i) => { const a = desfase + (i / Math.max(1, items.length)) * Math.PI * 2 - Math.PI / 2; return { ...n, x: Math.cos(a) * radio, y: Math.sin(a) * radio }; });
  const espiral = (items: Omit<Nodo, 'x' | 'y'>[], paso: number) => items.map((n, i) => { const a = i * 2.399963, r = paso * Math.sqrt(i + 0.5); return { ...n, x: Math.cos(a) * r, y: Math.sin(a) * r }; });
  const notaNodo = (n: NotaR, r = 9): Omit<Nodo, 'x' | 'y'> => ({ id: 'n:' + n.id, k: 'n', t: n.t, r: Math.min(16, r + n.a.length * 0.8), color: C[dominante(n)], ref: n.id });

  const construir = () => {
    const paso = pila[pila.length - 1];
    const m = Math.min(W, H);
    const nuevos: Nodo[] = []; const ar: Arista[] = [];
    const personasDe = (ns: NotaR[], max: number) => {
      const cuenta = new Map<string, number>();
      ns.forEach(n => n.p.forEach(p => cuenta.set(p, (cuenta.get(p) ?? 0) + 1)));
      return [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([p, c]) => ({ id: 'p:' + p, k: 'p' as const, t: p, r: Math.min(12, 5 + c * 1.5), color: '#777', ref: p }));
    };
    if (paso.k === 'todo') {
      const base1 = [...datos.historias.map(h => ({ id: 'h:' + h.id, k: 'h' as const, t: h.t, r: Math.min(20, 9 + h.n.length * 2), color: '#111', ref: h.id })), ...datos.notas.filter(n => !enHistoria.has(n.id)).map(n => notaNodo(n))]
        .filter(x => !filtroPersona || (x.k === 'h' ? datos.historias.find(h => h.id === x.ref)!.n.some(id => porId.get(id)!.p.includes(filtroPersona)) : porId.get(x.ref)!.p.includes(filtroPersona)))
        .sort((a, b) => b.r - a.r);
      const paso1 = Math.max(16, m * 0.32 / Math.sqrt(Math.max(1, base1.length)));
      nuevos.push(...espiral(base1, paso1));
      const ps = personasDe(datos.notas, 10);
      nuevos.push(...anillo(ps, m * 0.45, 0.2));
      for (const p of ps) for (const x of base1) {
        const ns = x.k === 'h' ? datos.historias.find(h => h.id === x.ref)!.n.map(id => porId.get(id)!) : [porId.get(x.ref)!];
        if (ns.some(n => n.p.includes(p.ref))) ar.push({ a: p.id, b: x.id });
      }
    } else if (paso.k === 'historia' || paso.k === 'persona') {
      const ns = paso.k === 'historia' ? datos.historias.find(h => h.id === paso.id)!.n.map(id => porId.get(id)!).filter(Boolean) : datos.notas.filter(n => n.p.includes(paso.id));
      const centro: Nodo = paso.k === 'historia' ? { id: 'h:' + paso.id, k: 'h', t: datos.historias.find(h => h.id === paso.id)!.t, r: 18, color: '#111', ref: paso.id, x: 0, y: 0 } : { id: 'p:' + paso.id, k: 'p', t: paso.id, r: 14, color: '#777', ref: paso.id, x: 0, y: 0 };
      nuevos.push(centro);
      const anillo1 = anillo(ns.map(n => notaNodo(n)), m * 0.27);
      nuevos.push(...anillo1);
      anillo1.forEach(n => ar.push({ a: centro.id, b: n.id, fuerte: true }));
      if (paso.k === 'historia') {
        const ps = personasDe(ns, 8);
        nuevos.push(...anillo(ps, m * 0.44, 0.3));
        for (const p of ps) for (const n of ns) if (n.p.includes(p.ref)) ar.push({ a: p.id, b: 'n:' + n.id });
      }
    } else {
      const n = porId.get(paso.id)!;
      const centro: Nodo = { ...notaNodo(n, 14), x: 0, y: 0, r: 18 };
      nuevos.push(centro);
      const afs = anillo(n.a.map((a, i) => ({ id: 'a:' + i, k: 'a' as const, t: a.t, r: 9, color: C[a.e], ref: n.id, idx: i })), m * 0.25);
      nuevos.push(...afs);
      afs.forEach(a => ar.push({ a: centro.id, b: a.id, fuerte: true }));
      const doms = new Map<string, number[]>();
      n.a.forEach((a, i) => a.fu.forEach(u => { const d = dominio(u); if (!doms.has(d)) doms.set(d, []); if (!doms.get(d)!.includes(i)) doms.get(d)!.push(i); }));
      const fs = anillo([...doms.entries()].slice(0, 14).map(([d, is]) => ({ id: 'f:' + d, k: 'f' as const, t: d, r: Math.min(11, 5 + is.length * 1.5), color: '#9e9e9e', ref: d })), m * 0.44, 0.15);
      nuevos.push(...fs);
      fs.forEach(f => doms.get(f.ref)!.forEach(i => ar.push({ a: f.id, b: 'a:' + i })));
    }
    nuevos.forEach(n => { n.ox = origen[0]; n.oy = origen[1]; });
    nodos = nuevos; aristas = ar; sel = null; anim = 0; px = 0; py = 0; zoom = 1;
    pintarRuta(); pintarInfo();
    const t0 = performance.now();
    const paso2 = (ts: number) => { anim = Math.min(1, (ts - t0) / 380); dibujar(); if (anim < 1) requestAnimationFrame(paso2); };
    requestAnimationFrame(paso2);
  };

  const pos = (n: Nodo): [number, number] => {
    const e = 1 - Math.pow(1 - anim, 3);
    const x = (n.ox ?? 0) + (n.x - (n.ox ?? 0)) * e, y = (n.oy ?? 0) + (n.y - (n.oy ?? 0)) * e;
    return [W / 2 + (x + px) * zoom, H / 2 + (y + py) * zoom];
  };
  const vecinos = (id: string) => new Set(aristas.filter(a => a.a === id || a.b === id).flatMap(a => [a.a, a.b]));

  const dibujar = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const mapa = new Map(nodos.map(n => [n.id, n]));
    const vs = sel ? vecinos(sel.id) : null;
    for (const a of aristas) {
      const na = mapa.get(a.a), nb = mapa.get(a.b); if (!na || !nb) continue;
      const activa = vs ? vs.has(a.a) && vs.has(a.b) && (a.a === sel!.id || a.b === sel!.id) : false;
      const p1 = pos(na), p2 = pos(nb);
      g.globalAlpha = anim * (activa ? 0.9 : vs ? 0.12 : a.fuerte ? 0.45 : 0.22);
      g.strokeStyle = activa ? '#333' : '#b0b0b0'; g.lineWidth = activa ? 1.2 : 0.6;
      g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke();
    }
    g.globalAlpha = 1;
    for (const n of nodos) {
      const [x, y] = pos(n), r = n.r * Math.min(1.4, zoom);
      const tenue = vs && !vs.has(n.id) && n !== sel;
      g.globalAlpha = (tenue ? 0.25 : 1) * (0.3 + 0.7 * anim);
      if (pila.length === 1) { g.fillStyle = n.k === 'h' ? '#555' : n.k === 'p' ? '#b5b5b5' : '#8c8c8c'; g.beginPath(); g.arc(x, y, r * (n.k === 'h' ? 0.8 : 0.65), 0, Math.PI * 2); g.fill(); }
      else if (n.k === 'h') { g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.55, 0, Math.PI * 2); g.stroke(); }
      else if (n.k === 'p') { g.fillStyle = '#fff'; g.strokeStyle = '#777'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
      else if (n.k === 'f') { g.fillStyle = '#f3f3f3'; g.strokeStyle = '#9e9e9e'; g.lineWidth = 1; g.beginPath(); g.rect(x - r, y - r * 0.7, r * 2, r * 1.4); g.fill(); g.stroke(); }
      else { g.fillStyle = n.color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
      if (n === sel) { g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 4, 0, Math.PI * 2); g.stroke(); }
    }
    g.globalAlpha = 1;
    const etiquetar = nodos.length <= 14 ? nodos : nodos.filter(n => n === sel || n.k === 'h' || (vs && vs.has(n.id)) || (n.x === 0 && n.y === 0)).concat(nodos.filter(n => n.k !== 'h').sort((a, b) => b.r - a.r).slice(0, 4));
    const ocupados: number[][] = [];
    for (const n of [...new Set(etiquetar)].sort((a, b) => (b === sel ? 1 : 0) - (a === sel ? 1 : 0))) {
      if (anim < 0.6) break;
      const [x, y] = pos(n), lim = n.k === 'a' ? 30 : 26, txt = n.t.length > lim ? n.t.slice(0, lim - 1) + '…' : n.t;
      g.font = `${(n.x === 0 && n.y === 0) || n === sel ? 500 : 400} ${pila.length === 1 ? 10.5 : 11}px Inter, system-ui, sans-serif`;
      const w = g.measureText(txt).width, abajo = y < H - 30, x0 = Math.max(4, Math.min(W - w - 8, x - w / 2 - 2)), y0 = abajo ? y + n.r + 4 : y - n.r - 18;
      const caja = [x0, y0, x0 + w + 4, y0 + 14];
      if (n !== sel && ocupados.some(o => !(caja[2] < o[0] || caja[0] > o[2] || caja[3] < o[1] || caja[1] > o[3]))) continue;
      ocupados.push(caja);
      g.fillStyle = pila.length === 1 ? (n === sel ? '#111' : '#666') : n.k === 'a' ? TX[datos.notas.find(z => z.id === n.ref)?.a[n.idx ?? 0]?.e ?? 'sin'] : '#333';
      g.textAlign = 'left'; g.fillText(txt, x0 + 2, y0 + 11);
    }
  };

  const etiquetaPaso = (p: Paso) => p.k === 'todo' ? dict['red.todo'] : p.k === 'historia' ? datos.historias.find(h => h.id === p.id)?.t ?? '' : p.k === 'persona' ? p.id : porId.get(p.id)?.t ?? '';
  const pintarRuta = () => {
    ruta.innerHTML = pila.map((p, i) => i === pila.length - 1 ? `<span class="actual">${esc(etiquetaPaso(p).slice(0, 40))}</span>` : `<button type="button" data-i="${i}">${esc(etiquetaPaso(p).slice(0, 28))}</button>`).join('<span class="sep">›</span>');
  };
  const pintarInfo = () => {
    const paso = pila[pila.length - 1];
    let html = '';
    if (sel?.k === 'a') {
      const n = porId.get(sel.ref)!, a = n.a[sel.idx!];
      html = `<p class="tipo" style="color:${TX[a.e]}">${esc(dict[`ring.${a.e}`])}</p><h2>“${esc(a.t)}”</h2>${a.q ? `<p>${esc(a.q)}</p>` : ''}${a.fa.length ? `<p class="falta"><b>${esc(dict['red.falta'])}:</b> ${a.fa.map(esc).join(' · ')}</p>` : ''}${a.fu.length ? `<p class="fu">${a.fu.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(dominio(u))}</a>`).join(' · ')}</p>` : ''}<a class="ver" href="${base}/nota/${encodeURIComponent(n.id)}#a-${sel.idx}">${esc(dict['red.verAf'])} →</a>`;
    } else if (sel?.k === 'f') {
      html = `<p class="tipo">${esc(dict['red.fuente'])}</p><h2>${esc(sel.t)}</h2><a class="ver" href="${base}/fuente/${encodeURIComponent(sel.ref)}">${esc(dict['red.verFuente'])} →</a>`;
    } else if (paso.k === 'nota') {
      const n = porId.get(paso.id)!;
      html = `<p class="tipo">${esc(dict['red.nota'])}</p><h2>${esc(n.t)}</h2><p>${esc(dict['red.afs'].replace('{n}', String(n.a.length)))}</p><a class="ver" href="${base}/nota/${encodeURIComponent(n.id)}">${esc(dict['red.verNota'])} →</a>`;
    } else html = `<p class="ayuda">${esc(dict['red.ayuda'])}</p>`;
    info.innerHTML = html;
  };

  const entrar = (n: Nodo) => {
    const [x, y] = pos(n); origen = [(x - W / 2) / zoom - px, (y - H / 2) / zoom - py];
    if (n.k === 'h') pila.push({ k: 'historia', id: n.ref });
    else if (n.k === 'p') pila.push({ k: 'persona', id: n.ref });
    else if (n.k === 'n') pila.push({ k: 'nota', id: n.ref });
    construir();
  };
  const tocar = (x: number, y: number) => {
    let mejor: Nodo | null = null, d = 24;
    for (const n of nodos) { const p = pos(n); const dd = Math.hypot(p[0] - x, p[1] - y) - n.r; if (dd < d) { d = dd; mejor = n; } }
    if (!mejor) { sel = null; pintarInfo(); dibujar(); return; }
    const esCentro = mejor.x === 0 && mejor.y === 0 && pila.length > 1;
    if (mejor.k === 'a' || mejor.k === 'f' || esCentro) { sel = sel === mejor ? null : mejor; pintarInfo(); dibujar(); return; }
    if (sel === mejor || nodos.length <= 30) entrar(mejor); else { sel = mejor; pintarInfo(); dibujar(); }
  };

  ruta.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-i]'); if (!b) return;
    pila.length = Number(b.dataset.i) + 1; origen = [0, 0]; construir();
  });
  const punteros = new Map<number, { x: number; y: number }>();
  let movido = 0, distPinza = 0;
  lienzo.addEventListener('pointerdown', e => { lienzo.setPointerCapture(e.pointerId); punteros.set(e.pointerId, { x: e.clientX, y: e.clientY }); movido = 0; if (punteros.size === 2) { const [a, b] = [...punteros.values()]; distPinza = Math.hypot(a.x - b.x, a.y - b.y); } });
  lienzo.addEventListener('pointermove', e => {
    const prev = punteros.get(e.pointerId); if (!prev) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size === 2) { const [a, b] = [...punteros.values()]; const dd = Math.hypot(a.x - b.x, a.y - b.y); if (distPinza) zoom = Math.max(0.5, Math.min(3, zoom * dd / distPinza)); distPinza = dd; movido = 99; dibujar(); return; }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y; movido += Math.abs(dx) + Math.abs(dy);
    px += dx / zoom; py += dy / zoom; dibujar();
  });
  const soltar = (e: PointerEvent) => { if (!punteros.has(e.pointerId)) return; punteros.delete(e.pointerId); if (punteros.size < 2) distPinza = 0; if (movido < 6 && !punteros.size) { const r = lienzo.getBoundingClientRect(); tocar(e.clientX - r.left, e.clientY - r.top); } };
  lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
  lienzo.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(0.5, Math.min(3, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); dibujar(); }, { passive: false });

  Object.defineProperty(lienzo, 'puntos', { value: () => nodos.map(n => ({ id: n.id, k: n.k, xy: pos(n) })), configurable: true });
  return {
    mostrar: () => { medir(); construir(); },
    redimensionar: () => { medir(); construir(); },
    persona: (p: string) => { filtroPersona = p; if (pila.length === 1) construir(); },
  };
}
