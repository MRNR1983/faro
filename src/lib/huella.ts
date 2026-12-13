export type ContenidoHuella = {
  url: string;
  fecha: string;
  resumen: string;
  ideas: { enunciado?: string; estado_evidencia?: string; fuentes?: string[] }[];
};

export function canonico(c: ContenidoHuella): string {
  return JSON.stringify({
    url: c.url ?? '',
    fecha: c.fecha ?? '',
    resumen: c.resumen ?? '',
    ideas: (c.ideas ?? []).map(i => [i.enunciado ?? '', i.estado_evidencia ?? '', [...(i.fuentes ?? [])].sort()]),
  });
}

export async function sha256(texto: string): Promise<string> {
  const datos = new TextEncoder().encode(texto);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', datos);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function huella(c: ContenidoHuella): Promise<string> {
  return sha256(canonico(c));
}
