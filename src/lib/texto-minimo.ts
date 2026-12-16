export const MIN_LETRAS = 20;
export const MIN_PALABRAS = 4;

export function textoSuficiente(t: string): boolean {
  const limpio = String(t ?? '').trim();
  return limpio.length >= MIN_LETRAS && limpio.split(/\s+/).filter(w => /\p{L}/u.test(w)).length >= MIN_PALABRAS;
}

export function faltante(t: string): { letras: number; palabras: number } {
  const limpio = String(t ?? '').trim();
  const palabras = limpio ? limpio.split(/\s+/).filter(w => /\p{L}/u.test(w)).length : 0;
  return { letras: Math.max(0, MIN_LETRAS - limpio.length), palabras: Math.max(0, MIN_PALABRAS - palabras) };
}
