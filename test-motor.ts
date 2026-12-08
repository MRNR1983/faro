import { procesarNotaCompleta } from './scripts/pipeline';

const nota = "El consejero electoral Arturo Castillo dijo que Guadalupe Taddei podría enfrentar prisión preventiva por enriquecimiento ilícito. La FGR aún no ha iniciado una investigación formal.";

console.log('Iniciando prueba del motor...');
procesarNotaCompleta(nota, 'https://ejemplo.com/nota-de-prueba')
  .then(r => console.log('✅ RESULTADO:', r))
  .catch(e => console.error('❌ ERROR FATAL:', e));
