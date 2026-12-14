import 'dotenv/config';

const base = process.argv[2] ?? 'http://localhost:4321';
const maximo = Number(process.argv[3] ?? 20);
const secreto = String(process.env.CRON_SECRET ?? '').trim();
const fallidas: string[] = [];
const hora = () => new Date().toISOString();

for (let i = 1; i <= maximo; i++) {
  const inicio = Date.now();
  const r = await fetch(`${base}/api/rastreo?pendientes=1&saltar=${encodeURIComponent(fallidas.join(','))}`, {
    headers: secreto ? { Authorization: `Bearer ${secreto}` } : {},
  });
  const d: any = await r.json().catch(() => ({}));
  const seg = Math.round((Date.now() - inicio) / 1000);
  if (r.status === 401) { console.log(`${hora()} no autorizado: revisa CRON_SECRET`); process.exit(1); }
  if (!r.ok) {
    console.log(`${hora()} ${d.nota ?? 'sin id'} falló en ${seg} s: ${d.error ?? r.status}`);
    if (!d.nota) process.exit(1);
    fallidas.push(d.nota);
    continue;
  }
  if (!d.revisada) { console.log(`${hora()} listo: no quedan notas pendientes${fallidas.length ? `; fallaron ${fallidas.join(', ')}` : ''}`); break; }
  console.log(`${hora()} ${d.revisada} actualizada a v${d.version} en ${seg} s, guardada: ${d.guardado}, faltan ${d.pendientes}`);
}
