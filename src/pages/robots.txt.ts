import { origenPublico } from '../lib/origen';
import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = ({ url, request }) => new Response(
  `User-agent: *\nDisallow: /api/\nDisallow: /og/\nAllow: /\n\nSitemap: ${origenPublico(request, url)}/sitemap.xml\n`,
  { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } }
);
