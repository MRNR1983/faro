import fs from 'node:fs';
let figuras = JSON.parse(fs.readFileSync('data/figuras.json', 'utf8'));
let unicas = new Map();
figuras.forEach((f: any) => {
  if (!unicas.has(f.slug) || f.nivel === 'evaluado') {
    unicas.set(f.slug, f);
  }
});
fs.writeFileSync('data/figuras.json', JSON.stringify(Array.from(unicas.values()), null, 2));
console.log('✅ figuras.json limpiado y sin duplicados.');
