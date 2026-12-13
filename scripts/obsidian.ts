import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createClient } from '@supabase/supabase-js';
import { normalizar } from '../src/lib/notas';
import { construirBoveda } from '../src/lib/boveda';

const VAULT_POR_DEFECTO = path.join(os.homedir(), 'Library/CloudStorage/GoogleDrive-mauricio.r.navarro@gmail.com/My Drive/mrnr');
const vault = (process.env.OBSIDIAN_VAULT || VAULT_POR_DEFECTO).replace(/^~/, os.homedir());
const destino = path.join(vault, process.env.OBSIDIAN_CARPETA || 'Faro');
const MANIFIESTO = path.join(destino, '.faro-sync.json');

const sinSello = (t: string) => t.replace(/^sincronizado: .*$/m, '');

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Faltan SUPABASE_URL y la llave en .env');
  if (!fs.existsSync(vault)) throw new Error(`No existe el vault: ${vault}. Define OBSIDIAN_VAULT en .env`);
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await sb.from('notas').select('*').order('fecha', { ascending: false });
  if (error) throw new Error(error.message);
  const notas = (data ?? []).map(n => normalizar(n, 'servidor'));
  const archivos = construirBoveda(notas);

  fs.mkdirSync(destino, { recursive: true });
  const previos: string[] = fs.existsSync(MANIFIESTO) ? JSON.parse(fs.readFileSync(MANIFIESTO, 'utf8')) : [];
  let creados = 0, actualizados = 0, iguales = 0, retirados = 0;
  for (const [rel, contenido] of Object.entries(archivos)) {
    const ruta = path.join(destino, rel);
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
    if (fs.existsSync(ruta)) {
      if (sinSello(fs.readFileSync(ruta, 'utf8')) === sinSello(contenido)) { iguales++; continue; }
      actualizados++;
    } else creados++;
    fs.writeFileSync(ruta, contenido);
  }
  for (const rel of previos) {
    if (archivos[rel]) continue;
    const ruta = path.join(destino, rel);
    if (fs.existsSync(ruta)) { fs.unlinkSync(ruta); retirados++; }
  }
  fs.writeFileSync(MANIFIESTO, JSON.stringify(Object.keys(archivos).sort(), null, 1));
  console.log(`Faro -> ${destino}\n${notas.length} notas · ${creados} creados · ${actualizados} actualizados · ${iguales} sin cambios · ${retirados} retirados`);
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });
