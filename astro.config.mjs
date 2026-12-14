import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

export default defineConfig({
  output: 'server',
  adapter: vercel({ maxDuration: 60, includeFiles: ['./fonts/DejaVuSans-Bold.ttf', './fonts/DejaVuSansMono-Bold.ttf'] }),
});
