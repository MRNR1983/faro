export const MIN_LETRAS = 20;
export const MIN_PALABRAS = 4;

export function textoSuficiente(t: string): boolean {
  const limpio = String(t ?? '').trim();
  return limpio.length >= MIN_LETRAS && limpio.split(/\s+/).filter(w => /\p{L}/u.test(w)).length >= MIN_PALABRAS;
}
