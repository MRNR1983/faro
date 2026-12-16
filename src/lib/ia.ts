import { pedirConLimite, ErrorFaro, ESPERAS } from './red';

type Mensaje = { role: 'system' | 'user'; content: string };

export function proveedorIA(): { nombre: string; url: string; modelo: string; key?: string } {
  const ollama = String(import.meta.env.OLLAMA_URL ?? '').trim().replace(/\/$/, '');
  if (ollama) {
    return { nombre: 'ollama', url: `${ollama}/v1/chat/completions`, modelo: import.meta.env.OLLAMA_MODEL || 'qwen2.5:7b' };
  }
  return { nombre: 'deepseek', url: 'https://api.deepseek.com/chat/completions', modelo: 'deepseek-chat', key: import.meta.env.DEEPSEEK_API_KEY };
}

export async function pedirJSON(mensajes: Mensaje[], hasta?: number): Promise<Record<string, any>> {
  const p = proveedorIA();
  const res = await pedirConLimite(p.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(p.key ? { Authorization: `Bearer ${p.key}` } : {}) },
    body: JSON.stringify({ model: p.modelo, response_format: { type: 'json_object' }, messages: mensajes, temperature: 0.2 })
  }, { espera: ESPERAS.ia, intentos: 2, servicio: 'El modelo', hasta });
  if (!res.ok) throw new ErrorFaro(`El modelo respondió con error ${res.status}.`, 502, 'ia');
  const data = await res.json().catch(() => null);
  const contenido = data?.choices?.[0]?.message?.content;
  if (!contenido) throw new ErrorFaro('El modelo no devolvió respuesta.', 502, 'ia');
  const limpio = String(contenido).replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(limpio); } catch { throw new ErrorFaro('El modelo devolvió una respuesta incompleta.', 502, 'ia'); }
}
