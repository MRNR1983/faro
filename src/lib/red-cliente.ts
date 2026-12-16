type Af = { t: string; e: 'favor' | 'contra' | 'sin'; q: string; fu: string[]; fa: string[] };
type NotaR = { id: string; t: string; h: string; he: string; f: string; p: string[]; a: Af[] };
type HistR = { id: string; t: string; n: string[] };
type Paso = { k: 'todo' } | { k: 'historia'; id: string } | { k: 'persona'; id: string } | { k: 'nota'; id: string };
type Nodo = { id: string; k: 'h' | 'n' | 'p' | 'a' | 'f'; t: string; x: number; y: number; r: number; color: string; ref: string; idx?: number; ox?: number; oy?: number; lineas?: string[]; w?: number; fijo?: boolean; vx?: number; vy?: number; fecha?: number; nace?: number; lado?: 'abajo' | 'arriba' | 'izq' | 'der' };
type Arista = { a: string; b: string; fuerte?: boolean; dir?: boolean; et?: string };

export function iniciarRed(o: { lienzo: HTMLCanvasElement; ruta: HTMLElement; info: HTMLElement; tiempo?: { play: HTMLButtonElement; linea: HTMLInputElement; fecha: HTMLElement }; datos: { notas: NotaR[]; historias: HistR[] }; dict: Record<string, string>; base: string; colores: Record<string, string>; texto: Record<string, string> }) {
  const { lienzo, ruta, info, datos, dict, base, colores: C, texto: TX, tiempo } = o;
  const ms = (f: string) => { const t = Date.parse(f); return isNaN(t) ? 0 : t; };
  const fechas = datos.notas.map(n => ms(n.f)).filter(Boolean);
  const tMin = fechas.length ? Math.min(...fechas) : 0, tMax = fechas.length ? Math.max(...fechas) : 0;
  let tCorte = Infinity, jugando = false, ultimo = 0;
  const g = lienzo.getContext('2d')!;
  const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
  const dominio = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  const porId = new Map(datos.notas.map(n => [n.id, n]));
  const enHistoria = new Set(datos.historias.flatMap(h => h.n));
  const dominante = (n: NotaR) => { const f = n.a.filter(a => a.e === 'favor').length, c = n.a.filter(a => a.e === 'contra').length, s = n.a.length - f - c; return f > c && f >= s ? 'favor' : c > f && c >= s ? 'contra' : 'sin'; };
  let W = 0, H = 0, dpr = 1, zoom = 1, px = 0, py = 0, nodos: Nodo[] = [], aristas: Arista[] = [], sel: Nodo | null = null, hover: Nodo | null = null, anim = 1, origen: [number, number] = [0, 0], alfa = 0, arrastre: Nodo | null = null, candidato: Nodo | null = null, corriendo = false;
  const pila: Paso[] = [{ k: 'todo' }];
  let filtroPersona = '';

  const medir = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = lienzo.clientWidth; H = lienzo.clientHeight; lienzo.width = W * dpr; lienzo.height = H * dpr; };
  const anillo = (items: Omit<Nodo, 'x' | 'y'>[], radio: number, desfase = 0) => items.map((n, i) => { const a = desfase + (i / Math.max(1, items.length)) * Math.PI * 2 - Math.PI / 2; return { ...n, x: Math.cos(a) * radio, y: Math.sin(a) * radio }; });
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
      const ps = personasDe(datos.notas, 10);
      const todos = [...base1];
      ps.forEach((p, i) => todos.splice(Math.min(todos.length, Math.round((i + 1) * todos.length / (ps.length + 1)) + i), 0, p));
      const maxCols = Math.max(2, Math.floor((W / 0.72 - 16) / 136)), cols = Math.max(2, Math.min(maxCols, Math.round(Math.sqrt(todos.length * (W * 74) / (Math.max(200, H - 120) * 136))))), filas = Math.ceil(todos.length / cols);
      nuevos.push(...todos.map((n, i) => { const f = Math.floor(i / cols), c = i % cols; return { ...n, x: (c - (cols - 1) / 2) * 136 + (f % 2 ? 14 : -14), y: (f - (filas - 1) / 2) * 74 }; }));
      for (const p of ps) for (const x of base1) {
        const ns = x.k === 'h' ? datos.historias.find(h => h.id === x.ref)!.n.map(id => porId.get(id)!) : [porId.get(x.ref)!];
        if (ns.some(n => n.p.includes(p.ref))) ar.push({ a: p.id, b: x.id });
      }
    } else if (paso.k === 'historia' || paso.k === 'persona') {
      const ns = paso.k === 'historia' ? datos.historias.find(h => h.id === paso.id)!.n.map(id => porId.get(id)!).filter(Boolean) : datos.notas.filter(n => n.p.includes(paso.id));
      const centro: Nodo = paso.k === 'historia' ? { id: 'h:' + paso.id, k: 'h', t: datos.historias.find(h => h.id === paso.id)!.t, r: 18, color: '#111', ref: paso.id, x: 0, y: 0 } : { id: 'p:' + paso.id, k: 'p', t: paso.id, r: 14, color: '#777', ref: paso.id, x: 0, y: 0 };
      if (paso.k === 'historia') {
        const vertical = W < H * 1.1, paso1 = vertical ? 100 : 175;
        const hilo = ns.map((n, i) => ({ ...notaNodo(n), x: vertical ? (i % 2 ? 46 : -46) : (i - (ns.length - 1) / 2) * paso1, y: vertical ? (i - (ns.length - 1) / 2) * paso1 : (i % 2 ? 46 : -46), lado: (vertical ? (i % 2 ? 'der' : 'izq') : (i % 2 ? 'abajo' : 'arriba')) as Nodo['lado'] }));
        centro.x = 0; centro.y = vertical ? -((ns.length - 1) / 2) * paso1 - 125 : -230; centro.fijo = true; centro.lado = 'arriba';
        nuevos.push(centro, ...hilo);
        hilo.forEach((n, i) => { if (i) ar.push({ a: hilo[i - 1].id, b: n.id, fuerte: true, dir: true, et: ns[i].he || 'avanza' }); });
        if (hilo.length) ar.push({ a: centro.id, b: hilo[0].id });
        const ps = personasDe(ns, 8);
        const yP = vertical ? ((ns.length - 1) / 2) * paso1 + 105 : 210;
        nuevos.push(...ps.map((p, i) => ({ ...p, x: (i - (ps.length - 1) / 2) * 110, y: yP })));
        for (const p of ps) for (const n of ns) if (n.p.includes(p.ref)) ar.push({ a: p.id, b: 'n:' + n.id });
      } else {
        nuevos.push(centro);
        const anillo1 = anillo(ns.map(n => notaNodo(n)), m * 0.27);
        nuevos.push(...anillo1);
        anillo1.forEach(n => ar.push({ a: centro.id, b: n.id, fuerte: true }));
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
    const primera = (ids: string[]) => Math.min(...ids.map(id => ms(porId.get(id)?.f ?? '')).filter(Boolean), Infinity);
    nuevos.forEach(n => {
      n.fecha = n.k === 'n' ? ms(porId.get(n.ref)!.f) : n.k === 'h' ? primera(datos.historias.find(h => h.id === n.ref)!.n) : n.k === 'p' ? primera(datos.notas.filter(z => z.p.includes(n.ref)).map(z => z.id)) : 0;
      if (!isFinite(n.fecha ?? 0)) n.fecha = 0;
      n.nace = 0;
    });
    const grado = new Map<string, number>();
    ar.forEach(a => { grado.set(a.a, (grado.get(a.a) ?? 0) + 1); grado.set(a.b, (grado.get(a.b) ?? 0) + 1); });
    const baseR: Record<Nodo['k'], number> = { h: 7, n: 5, p: 4, a: 6, f: 4 };
    nuevos.forEach(n => { if (!(n.fijo || (n.x === 0 && n.y === 0 && pila.length > 1))) n.r = Math.min(22, baseR[n.k] + 2.4 * Math.sqrt(grado.get(n.id) ?? 0)); n.vx = 0; n.vy = 0; });
    pintarRuta();
    nodos = nuevos; aristas = ar;
    acomodar(nuevos, pila.length > 1);
    if (!historiaFija()) for (let i = 0; i < 140; i++) fisica(1 - (i / 140) * 0.9, 1);
    resolver(nuevos, 500);
    ajustar(nuevos);
    nuevos.forEach(n => { n.ox = origen[0]; n.oy = origen[1]; });
    sel = null; hover = null; anim = 0; alfa = 0;
    pintarInfo();
    const t0 = performance.now();
    const paso2 = (ts: number) => { anim = Math.min(1, (ts - t0) / 380); dibujar(); if (anim < 1) requestAnimationFrame(paso2); };
    requestAnimationFrame(paso2);
  };

  const FS = 11, LH = 13.5;
  const envolver = (t: string, maxW: number, maxL: number) => {
    g.font = `400 ${FS}px Inter, system-ui, sans-serif`;
    const palabras = t.split(/\s+/).filter(Boolean), lineas: string[] = [];
    let actual = '';
    for (const w of palabras) {
      const prueba = actual ? actual + ' ' + w : w;
      if (g.measureText(prueba).width <= maxW || !actual) actual = prueba; else { lineas.push(actual); actual = w; }
    }
    if (actual) lineas.push(actual);
    if (lineas.length > maxL) { const resto = lineas.slice(maxL - 1).join(' '); lineas.length = maxL - 1; let u = resto; while (u.length > 1 && g.measureText(u + '…').width > maxW) u = u.slice(0, -1); lineas.push(u.trimEnd() + '…'); }
    return lineas;
  };
  const caja = (n: Nodo) => {
    const w = n.w ?? n.r * 2, h = (n.lineas?.length ?? 0) * LH, m = Math.max(n.r, h / 2);
    if (n.lado === 'arriba') return [n.x - w / 2 - 5, n.y - n.r - 6 - h, n.x + w / 2 + 5, n.y + n.r + 3];
    if (n.lado === 'izq') return [n.x - n.r - 7 - w, n.y - m - 3, n.x + n.r + 3, n.y + m + 3];
    if (n.lado === 'der') return [n.x - n.r - 3, n.y - m - 3, n.x + n.r + 7 + w, n.y + m + 3];
    return [n.x - w / 2 - 5, n.y - n.r - 3, n.x + w / 2 + 5, n.y + n.r + 6 + h];
  };
  const acomodar = (lista: Nodo[], conCentro: boolean) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const n of lista) {
      n.lineas = envolver(n.t, n.k === 'a' ? 150 : n.k === 'f' ? 120 : pila.length === 1 ? 116 : n.lado === 'izq' || n.lado === 'der' ? 118 : 132, n.k === 'a' ? 6 : 5);
      g.font = `400 ${FS}px Inter, system-ui, sans-serif`;
      n.w = Math.max(n.r * 2, ...n.lineas.map(l => g.measureText(l).width));
      n.fijo = n.fijo || (conCentro && n.x === 0 && n.y === 0);
    }
    resolver(lista, 500);
  };
  const resolver = (lista: Nodo[], pasadas: number) => {
    for (let it = 0; it < pasadas; it++) {
      let movio = false;
      for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
        const a = lista[i], b = lista[j], A = caja(a), B = caja(b);
        const ox = Math.min(A[2], B[2]) - Math.max(A[0], B[0]), oy = Math.min(A[3], B[3]) - Math.max(A[1], B[1]);
        if (ox <= 0 || oy <= 0) continue;
        movio = true;
        const cxA = (A[0] + A[2]) / 2, cxB = (B[0] + B[2]) / 2, cyA = (A[1] + A[3]) / 2, cyB = (B[1] + B[3]) / 2;
        let dx = 0, dy = 0;
        if (ox < oy) dx = (ox / 2 + 0.5) * (cxA >= cxB ? 1 : -1); else dy = (oy / 2 + 0.5) * (cyA >= cyB ? 1 : -1);
        const fa = a.fijo || a === arrastre, fb = b.fijo || b === arrastre;
        if (fa && fb) continue;
        if (fa) { b.x -= dx * 2; b.y -= dy * 2; } else if (fb) { a.x += dx * 2; a.y += dy * 2; } else { a.x += dx; a.y += dy; b.x -= dx; b.y -= dy; }
      }
      if (!movio) return true;
    }
    return false;
  };
  const ajustar = (lista: Nodo[]) => {
    const cs = lista.map(caja);
    const x0 = Math.min(...cs.map(c => c[0])), x1 = Math.max(...cs.map(c => c[2])), y0 = Math.min(...cs.map(c => c[1])), y1 = Math.max(...cs.map(c => c[3]));
    const arriba = 64 + Math.max(0, ruta.offsetHeight - 32), abajo = (tiempo && tMax > tMin ? 58 : 14) + (pila.length === 1 ? 38 : 0);
    zoom = Math.max(0.7, Math.min(1.25, (W - 20) / (x1 - x0), (H - arriba - abajo) / (y1 - y0)));
    px = -(x0 + x1) / 2; py = -(y0 + y1) / 2 + (arriba - abajo) / 2 / zoom;
  };
  const historiaFija = () => pila[pila.length - 1].k === 'historia';
  const visible = (n: Nodo) => n.fijo || !n.fecha || n.fecha <= tCorte;
  const visibles = () => nodos.filter(visible);
  const fisica = (a: number, pasadas: number) => {
    const L = pila.length === 1 ? 105 : 150, mapa = new Map(nodos.map(n => [n.id, n]));
    for (let i = 0; i < nodos.length; i++) for (let j = i + 1; j < nodos.length; j++) {
      const A = nodos[i], B = nodos[j]; let dx = B.x - A.x, dy = B.y - A.y; const d2 = Math.max(dx * dx + dy * dy, 60);
      if (d2 > 360000) continue;
      const d = Math.sqrt(d2), f = (2600 * a) / d2; dx /= d; dy /= d;
      A.vx! -= dx * f; A.vy! -= dy * f; B.vx! += dx * f; B.vy! += dy * f;
    }
    for (const e of aristas) {
      const A = mapa.get(e.a), B = mapa.get(e.b); if (!A || !B) continue;
      const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, k = ((d - L) / d) * 0.035 * a;
      A.vx! += dx * k; A.vy! += dy * k; B.vx! -= dx * k; B.vy! -= dy * k;
    }
    for (const n of nodos) {
      if (n.fijo || n === arrastre) { n.vx = 0; n.vy = 0; continue; }
      n.vx! -= n.x * 0.004 * a; n.vy! -= n.y * 0.004 * a;
      n.vx! *= 0.55; n.vy! *= 0.55;
      n.x += Math.max(-30, Math.min(30, n.vx!)); n.y += Math.max(-30, Math.min(30, n.vy!));
    }
    resolver(nodos, pasadas);
  };
  const bucle = () => {
    if (anim < 1) { requestAnimationFrame(bucle); return; }
    if (historiaFija()) resolver(visibles(), 3); else fisica(alfa, 3);
    alfa *= 0.965;
    if (alfa > 0.012 || arrastre) { dibujar(); requestAnimationFrame(bucle); }
    else { resolver(visibles(), 500); dibujar(); corriendo = false; }
  };
  const calentar = (a: number) => { alfa = Math.max(alfa, a); if (!corriendo) { corriendo = true; requestAnimationFrame(bucle); } };
  const aMundo = (sx: number, sy: number): [number, number] => [(sx - W / 2) / zoom - px, (sy - H / 2) / zoom - py];
  const pos = (n: Nodo): [number, number] => {
    const e = 1 - Math.pow(1 - anim, 3);
    const x = (n.ox ?? 0) + (n.x - (n.ox ?? 0)) * e, y = (n.oy ?? 0) + (n.y - (n.oy ?? 0)) * e;
    return [W / 2 + (x + px) * zoom, H / 2 + (y + py) * zoom];
  };
  const vecinos = (id: string) => new Set(aristas.filter(a => a.a === id || a.b === id).flatMap(a => [a.a, a.b]));

  const dibujar = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#fcfcfc'; g.fillRect(0, 0, W, H);
    let paso = 22 * zoom; while (paso < 14) paso *= 2; while (paso > 40) paso /= 2;
    const ox = ((W / 2 + px * zoom) % paso + paso) % paso, oy = ((H / 2 + py * zoom) % paso + paso) % paso;
    g.fillStyle = '#d9d9d9';
    for (let x = ox; x < W; x += paso) for (let y = oy; y < H; y += paso) g.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    const mapa = new Map(nodos.map(n => [n.id, n]));
    const foco = sel ?? hover, vs = foco ? vecinos(foco.id) : null;
    const ahora = performance.now();
    const escala = (n: Nodo) => n.nace ? Math.min(1, (ahora - n.nace) / 320) : 1;
    for (const a of aristas) {
      const na = mapa.get(a.a), nb = mapa.get(a.b); if (!na || !nb || !visible(na) || !visible(nb)) continue;
      const activa = vs ? vs.has(a.a) && vs.has(a.b) && (a.a === foco!.id || a.b === foco!.id) : false;
      const p1 = pos(na), p2 = pos(nb);
      g.globalAlpha = anim * (activa ? 0.9 : vs ? 0.12 : a.fuerte ? 0.45 : 0.22);
      g.strokeStyle = activa ? '#333' : '#b0b0b0'; g.lineWidth = activa ? 1.2 : 0.6;
      g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke();
      if (a.dir && anim > 0.5) {
        const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, rb = nb.r * zoom + 3, bx = p2[0] - ux * rb, by = p2[1] - uy * rb, t = 8;
        const col = a.et === 'contradice' ? C.contra : a.et === 'confirma' ? C.favor : '#777';
        g.globalAlpha = activa || !vs ? 0.9 : 0.25; g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(p1[0] + ux * (na.r * zoom + 3), p1[1] + uy * (na.r * zoom + 3)); g.lineTo(bx, by); g.stroke();
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - ux * t - uy * t * 0.5, by - uy * t + ux * t * 0.5); g.lineTo(bx - ux * t + uy * t * 0.5, by - uy * t - ux * t * 0.5); g.closePath(); g.fill();
        const et = dict[`story.state.${a.et}`] ?? '';
        if (et) { g.font = `500 ${10 * zoom}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2; const w = g.measureText(et).width; g.globalAlpha = 1; g.fillStyle = 'rgba(252,252,252,0.95)'; g.fillRect(mx - w / 2 - 3, my - 7 * zoom, w + 6, 13 * zoom); g.fillStyle = col; g.fillText(et, mx, my + 3.5 * zoom); }
      }
    }
    g.globalAlpha = 1;
    for (const n of nodos) {
      if (!visible(n)) continue;
      const [x, y] = pos(n), r = n.r * zoom * escala(n);
      const tenue = vs && !vs.has(n.id) && n !== foco;
      g.globalAlpha = (tenue ? 0.25 : 1) * (0.3 + 0.7 * anim);
      if (pila.length === 1) { g.fillStyle = n.k === 'h' ? '#555' : n.k === 'p' ? '#b5b5b5' : '#8c8c8c'; g.beginPath(); g.arc(x, y, r * (n.k === 'h' ? 0.8 : 0.65), 0, Math.PI * 2); g.fill(); }
      else if (n.k === 'h') { g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.55, 0, Math.PI * 2); g.stroke(); }
      else if (n.k === 'p') { g.fillStyle = '#fff'; g.strokeStyle = '#777'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
      else if (n.k === 'f') { g.fillStyle = '#f3f3f3'; g.strokeStyle = '#9e9e9e'; g.lineWidth = 1; g.beginPath(); g.rect(x - r, y - r * 0.7, r * 2, r * 1.4); g.fill(); g.stroke(); }
      else { g.fillStyle = n.color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
      if (n === sel) { g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 4, 0, Math.PI * 2); g.stroke(); }
    }
    g.globalAlpha = 1;
    if (anim > 0.5) {
      g.globalAlpha = Math.min(1, (anim - 0.5) * 2);
      g.textAlign = 'center';
      for (const n of nodos) {
        if (!visible(n) || escala(n) < 0.6) continue;
        const [x, y] = pos(n), tenue = vs && !vs.has(n.id) && n !== foco;
        const central = n.fijo || n === foco;
        g.font = `${central ? 500 : 400} ${FS * zoom}px Inter, system-ui, sans-serif`;
        g.fillStyle = tenue ? '#c4c4c4' : pila.length === 1 ? (n === sel ? '#111' : '#555') : n.k === 'a' ? TX[datos.notas.find(z => z.id === n.ref)?.a[n.idx ?? 0]?.e ?? 'sin'] : '#333';
        const nl = n.lineas?.length ?? 0;
        (n.lineas ?? []).forEach((l, k) => {
          if (n.lado === 'arriba') { g.textAlign = 'center'; g.fillText(l, x, y - (n.r + 6 + LH * (nl - 1 - k) + 3) * zoom); }
          else if (n.lado === 'izq') { g.textAlign = 'right'; g.fillText(l, x - (n.r + 6) * zoom, y + ((k - (nl - 1) / 2) * LH + 4) * zoom); }
          else if (n.lado === 'der') { g.textAlign = 'left'; g.fillText(l, x + (n.r + 6) * zoom, y + ((k - (nl - 1) / 2) * LH + 4) * zoom); }
          else { g.textAlign = 'center'; g.fillText(l, x, y + (n.r + 4 + LH * (k + 0.78)) * zoom); }
        });
      }
      g.globalAlpha = 1;
    }
  };

  const etiquetaPaso = (p: Paso) => p.k === 'todo' ? dict['red.todo'] : p.k === 'historia' ? datos.historias.find(h => h.id === p.id)?.t ?? '' : p.k === 'persona' ? p.id : porId.get(p.id)?.t ?? '';
  const pintarRuta = () => {
    const corto = (t: string, n: number) => { if (t.length <= n) return t; const c = t.slice(0, n); const e = c.lastIndexOf(' '); return (e > n * 0.6 ? c.slice(0, e) : c).trimEnd() + '…'; };
    ruta.innerHTML = pila.map((p, i) => i === pila.length - 1 ? `<span class="actual">${esc(corto(etiquetaPaso(p), 34))}</span>` : `<button type="button" data-i="${i}">${esc(corto(etiquetaPaso(p), 18))}</button>`).join('<span class="sep">›</span>');
  };
  const pintarInfo = () => {
    const paso = pila[pila.length - 1];
    let html = '';
    if (sel?.k === 'a') {
      const n = porId.get(sel.ref)!, a = n.a[sel.idx!];
      html = `<p class="tipo" style="color:${TX[a.e]}">${esc(dict[`ring.${a.e}`])}</p><h2>“${esc(a.t)}”</h2>${a.q ? `<p>${esc(a.q)}</p>` : ''}${a.fa.length ? `<p class="falta"><b>${esc(dict['red.falta'])}:</b> ${a.fa.map(esc).join(' · ')}</p>` : ''}${a.fu.length ? `<p class="fu">${a.fu.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(dominio(u))}</a>`).join(' · ')}</p>` : ''}<a class="ver" href="${base}/nota/${encodeURIComponent(n.id)}#a-${sel.idx}">${esc(dict['red.verAf'])} →</a>`;
    } else if (sel?.k === 'f') {
      html = `<p class="tipo">${esc(dict['red.fuente'])}</p><h2>${esc(sel.t)}</h2><a class="ver" href="${base}/fuente/${encodeURIComponent(sel.ref)}">${esc(dict['red.verFuente'])} →</a>`;
    } else if (sel && paso.k === 'nota' && sel.fijo) {
      const n = porId.get(paso.id)!;
      html = `<p class="tipo">${esc(dict['red.nota'])}</p><h2>${esc(n.t)}</h2><p>${esc(dict['red.afs'].replace('{n}', String(n.a.length)))}</p><a class="ver" href="${base}/nota/${encodeURIComponent(n.id)}">${esc(dict['red.verNota'])} →</a>`;
    } else if (sel && (sel.k === 'h' || sel.k === 'p' || sel.k === 'n')) {
      html = `<h2>${esc(sel.t)}</h2><p class="ayuda">${esc(dict['red.ayuda'])}</p>`;
    }
    info.innerHTML = html ? `<button type="button" class="cerrar-hoja" data-cerrar aria-label="×"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>` + html : '';
    info.classList.toggle('vacia', !html);
  };

  const entrar = (n: Nodo) => {
    const [x, y] = pos(n); origen = [(x - W / 2) / zoom - px, (y - H / 2) / zoom - py];
    if (n.k === 'h') pila.push({ k: 'historia', id: n.ref });
    else if (n.k === 'p') pila.push({ k: 'persona', id: n.ref });
    else if (n.k === 'n') pila.push({ k: 'nota', id: n.ref });
    construir();
  };
  const nodoEn = (x: number, y: number, margen = 24) => {
    let mejor: Nodo | null = null, d = margen;
    for (const n of visibles()) {
      const p = pos(n), c = caja(n), dentro = x >= W / 2 + (c[0] + px) * zoom && x <= W / 2 + (c[2] + px) * zoom && y >= H / 2 + (c[1] + py) * zoom && y <= H / 2 + (c[3] + py) * zoom;
      const dd = dentro ? 0 : Math.hypot(p[0] - x, p[1] - y) - n.r * zoom;
      if (dd < d) { d = dd; mejor = n; }
    }
    return mejor;
  };
  const tocar = (x: number, y: number) => {
    const mejor = nodoEn(x, y);
    if (!mejor) { sel = null; pintarInfo(); dibujar(); return; }
    const esCentro = !!mejor.fijo;
    if (mejor.k === 'a' || mejor.k === 'f' || esCentro) { sel = sel === mejor ? null : mejor; pintarInfo(); dibujar(); return; }
    if (sel === mejor || nodos.length <= 30) entrar(mejor); else { sel = mejor; pintarInfo(); dibujar(); }
  };

  info.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-cerrar]')) { sel = null; pintarInfo(); dibujar(); } });
  ruta.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-i]'); if (!b) return;
    pila.length = Number(b.dataset.i) + 1; origen = [0, 0]; construir();
  });
  const punteros = new Map<number, { x: number; y: number }>();
  let movido = 0, distPinza = 0;
  const local = (e: PointerEvent | WheelEvent) => { const r = lienzo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as [number, number]; };
  const zoomEn = (sx: number, sy: number, nuevo: number) => { const [wx, wy] = aMundo(sx, sy); zoom = Math.max(0.4, Math.min(3, nuevo)); px = (sx - W / 2) / zoom - wx; py = (sy - H / 2) / zoom - wy; };
  lienzo.addEventListener('pointerdown', e => {
    lienzo.setPointerCapture(e.pointerId); punteros.set(e.pointerId, { x: e.clientX, y: e.clientY }); movido = 0;
    if (punteros.size === 1) { const [x, y] = local(e); candidato = nodoEn(x, y, 6); if (candidato && candidato.fijo) candidato = null; }
    if (punteros.size === 2) { candidato = null; arrastre = null; const [a, b] = [...punteros.values()]; distPinza = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  lienzo.addEventListener('pointermove', e => {
    const prev = punteros.get(e.pointerId);
    if (!prev) { if (e.pointerType === 'mouse' && anim >= 1) { const [x, y] = local(e); const h = nodoEn(x, y, 4); if (h !== hover) { hover = h; lienzo.style.cursor = h ? 'pointer' : 'grab'; dibujar(); } } return; }
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()]; const dd = Math.hypot(a.x - b.x, a.y - b.y);
      const r = lienzo.getBoundingClientRect();
      if (distPinza) zoomEn((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, zoom * dd / distPinza);
      distPinza = dd; movido = 99; dibujar(); return;
    }
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y; movido += Math.abs(dx) + Math.abs(dy);
    if (candidato && movido > 4) {
      arrastre = candidato; hover = candidato;
      const [x, y] = local(e); const [wx, wy] = aMundo(x, y); arrastre.x = wx; arrastre.y = wy; arrastre.vx = 0; arrastre.vy = 0;
      lienzo.style.cursor = 'grabbing'; calentar(0.35); return;
    }
    if (!candidato) { px += dx / zoom; py += dy / zoom; lienzo.style.cursor = 'grabbing'; dibujar(); }
  });
  const soltar = (e: PointerEvent) => {
    if (!punteros.has(e.pointerId)) return; punteros.delete(e.pointerId); if (punteros.size < 2) distPinza = 0;
    const habia = arrastre; arrastre = null; candidato = null; lienzo.style.cursor = 'grab';
    if (habia) { calentar(0.15); return; }
    if (movido < 6 && !punteros.size) { const [x, y] = local(e); tocar(x, y); }
  };
  lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
  lienzo.addEventListener('pointerleave', () => { if (hover && !arrastre) { hover = null; dibujar(); } });
  lienzo.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomEn(x, y, zoom * Math.exp(-e.deltaY * 0.0015)); dibujar(); }, { passive: false });

  if (tiempo && tMax > tMin) {
    const fmt = (t: number) => new Date(t).toLocaleDateString(document.documentElement.lang || undefined, { dateStyle: 'medium' });
    const ponerCorte = (fr: number) => {
      const antes = tCorte, nuevo = fr >= 1 ? Infinity : tMin + (tMax - tMin) * fr;
      tCorte = nuevo; tiempo.linea.value = String(Math.round(fr * 1000)); tiempo.fecha.textContent = fmt(Math.min(nuevo, tMax));
      const t = performance.now();
      nodos.forEach(n => { if (n.fecha && n.fecha <= nuevo && !(n.fecha <= antes)) n.nace = t; });
      if (sel && !visible(sel)) { sel = null; pintarInfo(); }
      const animar = () => { dibujar(); if (nodos.some(n => n.nace && t + 340 > performance.now())) requestAnimationFrame(animar); };
      requestAnimationFrame(animar);
    };
    tiempo.fecha.textContent = fmt(tMax);
    tiempo.linea.addEventListener('input', () => { jugando = false; tiempo.play.textContent = dict['grafo.play']; ponerCorte(Number(tiempo.linea.value) / 1000); });
    const cuadro = (ts: number) => {
      if (!jugando) return;
      const fr = Math.min(1, Number(tiempo.linea.value) / 1000 + (ultimo ? (ts - ultimo) / 10000 : 0)); ultimo = ts;
      ponerCorte(fr);
      if (fr >= 1) { jugando = false; tiempo.play.textContent = dict['grafo.play']; return; }
      requestAnimationFrame(cuadro);
    };
    tiempo.play.addEventListener('click', () => {
      jugando = !jugando; tiempo.play.textContent = jugando ? dict['grafo.pausa'] : dict['grafo.play'];
      if (jugando) { if (Number(tiempo.linea.value) >= 1000) ponerCorte(0); ultimo = 0; requestAnimationFrame(cuadro); }
    });
  } else if (tiempo) tiempo.play.closest<HTMLElement>('.tiempo')?.classList.add('oculto');

  Object.defineProperty(lienzo, 'puntos', { value: () => visibles().map(n => { const c = caja(n); return { id: n.id, k: n.k, xy: pos(n), caja: [W / 2 + (c[0] + px) * zoom, H / 2 + (c[1] + py) * zoom, W / 2 + (c[2] + px) * zoom, H / 2 + (c[3] + py) * zoom], W, H, zoom }; }), configurable: true });
  return {
    mostrar: () => { medir(); construir(); },
    redimensionar: () => { medir(); construir(); },
    persona: (p: string) => { filtroPersona = p; if (pila.length === 1) construir(); },
  };
}
