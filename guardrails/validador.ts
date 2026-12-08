import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

const prohibidas = fs.readFileSync(path.resolve('guardrails/palabras-prohibidas.txt'), 'utf8')
  .split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));

const ItemSchema = z.object({
  signo: z.enum(['+', '-']),
  texto: z.string(),
  tipo_fuente: z.enum(['declaracion', 'documento', 'nota', 'columna']),
  fuente: z.string().url(),
  fecha: z.string()
});

export const EnunciadoSchema = z.object({
  figura: z.string(),
  tema: z.string(),
  fecha: z.string().datetime({ offset: true }),
  cita: z.string().min(1),
  rol: z.string(),
  fuente: z.string().url(),
  tipo_fuente: z.enum(['declaracion','documento','nota','columna']),
  items: z.array(ItemSchema),
  condicion_refutacion: z.string()
});

export function validarEnunciado(x: unknown) {
  const p = EnunciadoSchema.parse(x);
  for (const w of prohibidas) {
    if (p.cita.toLowerCase().includes(w) && p.tipo_fuente !== 'columna') {
      console.warn(`[warn] palabra prohibida en cita propia: ${w}`);
    }
  }
  return p;
}
