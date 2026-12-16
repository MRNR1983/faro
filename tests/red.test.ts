import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pedirConLimite, ErrorFaro } from '../src/lib/red.ts';

const original = globalThis.fetch;

test('reintenta una vez cuando el servicio responde 503', async () => {
  let llamadas = 0;
  globalThis.fetch = (async () => { llamadas++; return new Response('', { status: llamadas === 1 ? 503 : 200 }); }) as typeof fetch;
  const r = await pedirConLimite('https://ejemplo.test/x', {}, { intentos: 2 });
  globalThis.fetch = original;
  assert.equal(r.status, 200);
  assert.equal(llamadas, 2);
});

test('no reintenta errores 4xx', async () => {
  let llamadas = 0;
  globalThis.fetch = (async () => { llamadas++; return new Response('', { status: 400 }); }) as typeof fetch;
  const r = await pedirConLimite('https://ejemplo.test/x', {}, { intentos: 2 });
  globalThis.fetch = original;
  assert.equal(r.status, 400);
  assert.equal(llamadas, 1);
});

test('corta por tiempo y avisa con codigo lento', async () => {
  globalThis.fetch = ((_: unknown, init?: RequestInit) => new Promise((_ok, mal) => init?.signal?.addEventListener('abort', () => mal(init.signal!.reason)))) as typeof fetch;
  const vivo = setInterval(() => {}, 20);
  await assert.rejects(pedirConLimite('https://ejemplo.test/x', {}, { espera: 50, intentos: 2 }), (e: unknown) => e instanceof ErrorFaro && e.codigo === 'lento' && e.status === 504);
  clearInterval(vivo);
  globalThis.fetch = original;
});

test('no empieza si ya no queda tiempo del plazo', async () => {
  let llamadas = 0;
  globalThis.fetch = (async () => { llamadas++; return new Response(''); }) as typeof fetch;
  await assert.rejects(pedirConLimite('https://ejemplo.test/x', {}, { hasta: Date.now() + 1000 }), (e: unknown) => e instanceof ErrorFaro && e.codigo === 'lento');
  globalThis.fetch = original;
  assert.equal(llamadas, 0);
});
