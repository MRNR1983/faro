import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const PAO_VAULT_PATH = "/Users/mn/Library/CloudStorage/GoogleDrive-mauricio.r.navarro@gmail.com/My Drive/mrnr/Proyectos/Disrupthings";
const OUTPUT_BASE = path.resolve('data/posturas');

function walkDir(dir: string, callback: (path: string) => void) {
  fs.readdirSync(dir).forEach(f => {
    const dirPath = path.join(dir, f);
    const isDirectory = fs.statSync(dirPath).isDirectory();
    if (isDirectory) {
      walkDir(dirPath, callback);
    } else if (f.endsWith('.md')) {
      callback(path.join(dir, f));
    }
  });
}

async function processPaoFiles() {
  console.log('📂 Escaneando el Vault de PAO...');
  const files: string[] = [];
  walkDir(PAO_VAULT_PATH, (filePath) => {
    files.push(filePath);
  });

  console.log(`📄 Encontrados ${files.length} archivos Markdown. Procesando...`);

  let processedCount = 0;
  let errorCount = 0;

  for (const filePath of files) {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const { data, content } = matter(fileContent);

      if (!data.figura || !data.tema) {
        // Si no tiene figura o tema en el frontmatter, lo saltamos
        continue;
      }

      // Construimos el JSON con la estructura que espera Astro
      const postura = {
        id: data.id || path.basename(filePath, '.md'),
        figura: data.figura,
        tema: data.tema,
        fecha: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
        cita: data.cita || content.slice(0, 200).trim() + '...',
        rol: data.rol || 'No especificado',
        fuente: data.fuente || filePath,
        tipo_fuente: data.tipo_fuente || 'nota',
        items: data.items || [],
        condicion_refutacion: data.condicion_refutacion || 'Pendiente de definir.',
        etiqueta_cambio: data.etiqueta_cambio || 'Extraído de PAO.'
      };

      const dir = path.join(OUTPUT_BASE, postura.figura);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      const fileName = `${postura.fecha.split('T')[0]}-${postura.id.slice(0, 8)}.json`;
      const outputPath = path.join(dir, fileName);

      // Evitamos sobreescribir si ya existe
      if (!fs.existsSync(outputPath)) {
        fs.writeFileSync(outputPath, JSON.stringify(postura, null, 2));
        processedCount++;
      }

    } catch (e) {
      console.error(`❌ Error procesando ${filePath}:`, e);
      errorCount++;
    }
  }

  console.log(`\n✅ Proceso terminado.`);
  console.log(`   - Archivos nuevos procesados: ${processedCount}`);
  console.log(`   - Errores: ${errorCount}`);
}

processPaoFiles();
