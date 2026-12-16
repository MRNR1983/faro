import 'dotenv/config';

const base = process.argv[2] ?? 'https://faro-sooty.vercel.app';
const secreto = String(process.env.CRON_SECRET ?? '').trim();
const hora = () => new Date().toISOString();

for (let i = 0; i < 20; i++) {
  const r = await fetch(`${base}/api/categorizar`, { headers: secreto ? { Authorization: `Bearer ${secreto}` } : {} });
  const d: any = await r.json().catch(() => ({}));
  if (!r.ok) { console.log(`${hora()} falló: ${d.error ?? r.status}`); process.exit(1); }
  console.log(`${hora()} categorizadas ${d.categorizadas}, faltan ${d.pendientes}`);
  if (!d.pendientes || !d.categorizadas) break;
}
