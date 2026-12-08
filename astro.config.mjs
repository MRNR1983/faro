import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://evidencia.example',
  output: 'static',
  build: { format: 'directory' },
  vite: {
    server: {
      allowedHosts: ['.trycloudflare.com', 'localhost'],
      hmr: {
        protocol: 'wss',
        clientPort: 443
      }
    }
  }
});
