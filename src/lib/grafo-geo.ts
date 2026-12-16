export function semilla(id: string): number {
  let h = 2166136261;
  for (let k = 0; k < id.length; k++) { h ^= id.charCodeAt(k); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

export function direccion(f: number, s: number, c: number, id: string): [number, number, number] {
  let x = f, y = s, z = c;
  if (x + y + z === 0) y = 1;
  const a = semilla(id) * Math.PI * 2, r = 0.06;
  const t = x + y + z;
  x = x / t + Math.cos(a) * r;
  y = y / t + Math.sin(a) * r;
  z = z / t + Math.sin(a * 1.7) * r;
  x = Math.max(0.001, x); y = Math.max(0.001, y); z = Math.max(0.001, z);
  const m = Math.hypot(x, y, z);
  return [x / m, y / m, z / m];
}
