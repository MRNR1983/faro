import fs from 'node:fs';
import path from 'node:path';
import { procesarYGuardar } from './pipeline.ts';

const queueDir = path.resolve('data/queue');
const processedDir = path.resolve('data/queue/procesados');

async function runBatch() {
  const files = fs.readdirSync(queueDir).filter(f => f.endsWith('.txt'));
  
  if (files.length === 0) {
    console.log('⚠️ No hay archivos .txt en data/queue/. Agrega notas para procesar.');
    return;
  }

  console.log(`🚀 Iniciando procesamiento de ${files.length} notas...`);

  for (const file of files) {
    const filePath = path.join(queueDir, file);
    const texto = fs.readFileSync(filePath, 'utf8');
    
    console.log(`\n⏳ Procesando: ${file}`);
    try {
      const fecha = new Date().toISOString(); 
      const urlFalsa = "https://evidencia.example/nota";
      
      await procesarYGuardar(texto, fecha, urlFalsa);
      
      fs.renameSync(filePath, path.join(processedDir, file));
      console.log(`✅ Completado y movido a procesados.`);
    } catch (e) {
      console.error(`❌ Error procesando ${file}. Se deja en cola.`);
    }
  }
  
  console.log('\n🏁 Lote terminado.');
}

runBatch();
