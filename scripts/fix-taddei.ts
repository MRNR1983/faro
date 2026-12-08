import fs from 'node:fs';
import path from 'node:path';

const notaPath = path.resolve('data/notas/1793335156203/index.json');
const nota = JSON.parse(fs.readFileSync(notaPath, 'utf8'));

nota.ideas.forEach((idea: any) => {
  if (idea.figura === 'arturo-castillo' || idea.figura === 'juan-perez') {
    idea.tipo_enunciado = 'OPINION';
    idea.estado_evidencia = 'NA';
  } else {
    idea.tipo_enunciado = 'HECHO';
    idea.estado_evidencia = 'SI';
  }
});

fs.writeFileSync(notaPath, JSON.stringify(nota, null, 2));
console.log('✅ Nota de Taddei actualizada con las etiquetas de Opinión y Hecho.');
