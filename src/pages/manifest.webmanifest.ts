import type { APIRoute } from 'astro';
import { MARCA } from '../lib/marca';

export const prerender = true;

export const GET: APIRoute = () => new Response(JSON.stringify({
  name: MARCA,
  short_name: MARCA,
  description: 'Pega un link, texto, foto, audio o video y mira la evidencia antes de compartir.',
  start_url: '/?origen=app',
  scope: '/',
  display: 'standalone',
  background_color: '#ffffff',
  theme_color: '#111111',
  icons: [
    { src: '/icono-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icono-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  share_target: { action: '/compartir', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
}), { headers: { 'Content-Type': 'application/manifest+json' } });
