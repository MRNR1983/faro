export class ErrorFaro extends Error { constructor(msg: string, public status = 500, public codigo = 'servidor') { super(msg); } }

export const ESPERAS = { ia: 40000, busqueda: 12000, pagina: 8000 } as const;
export const PRESUPUESTO = 55000;
export const plazo = () => Date.now() + PRESUPUESTO;

const reintentable = (s: number) => s === 429 || s >= 500;
const pausa = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function pedirConLimite(url: string, init: RequestInit = {}, opciones: { espera?: number; intentos?: number; servicio?: string; hasta?: number } = {}): Promise<Response> {
  const espera = opciones.espera ?? ESPERAS.busqueda;
  const intentos = Math.max(1, opciones.intentos ?? 2);
  const servicio = opciones.servicio ?? new URL(url).hostname;
  let ultimo: unknown;
  for (let k = 1; k <= intentos; k++) {
    const queda = opciones.hasta ? opciones.hasta - Date.now() : Infinity;
    if (queda < 3000) { ultimo = Object.assign(new Error('sin tiempo'), { name: 'TimeoutError' }); break; }
    try {
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(Math.min(espera, queda)) });
      if (!reintentable(r.status) || k === intentos) return r;
      const tras = Number(r.headers.get('retry-after'));
      ultimo = new Error(`${servicio} respondió ${r.status}`);
      await pausa(Number.isFinite(tras) && tras > 0 ? Math.min(tras * 1000, 5000) : 800 * k);
    } catch (e) {
      ultimo = e;
      if (k === intentos || (e as Error)?.name === 'TimeoutError') break;
      await pausa(800 * k);
    }
  }
  const lento = (ultimo as Error)?.name === 'TimeoutError';
  throw new ErrorFaro(lento ? `${servicio} tardó demasiado en responder.` : `${servicio} no respondió.`, lento ? 504 : 502, lento ? 'lento' : 'servicio');
}
