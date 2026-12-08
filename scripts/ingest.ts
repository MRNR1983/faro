import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const queueDir = path.resolve('data/queue');
const urlsFile = path.resolve('data/urls.txt');

async function descargarNoticias() {
  if (!fs.existsSync(urlsFile)) {
    console.log('⚠️ Crea un archivo data/urls.txt con una URL por línea.');
    return;
  }

  const urls = fs.readFileSync(urlsFile, 'utf8').split('\n').map(u => u.trim()).filter(u => u.startsWith('http'));
  console.log(`🚀 Descargando ${urls.length} notas...`);

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    try {
      const res = await fetch(url);
      const html = await res.text();
      const $ = cheerio.load(html);
      
      // Extraemos todos los párrafos para armar el texto
      let texto = '';
      $('p').each((_, el) => {
        texto += $(el).text().trim() + '\n';
      });

      if (texto.length > 200) {
        const fileName = `nota-${Date.now()}-${i}.txt`;
        fs.writeFileSync(path.join(queueDir, fileName), texto);
        console.log(`✅ Guardado: ${fileName}`);
      } else {
        console.log(`⚠️ Texto muy corto o bloqueado en: ${url}`);
      }
    } catch (e) {
      console.error(`❌ Error descargando: ${url}`);
    }
  }
}

descargarNoticias();
