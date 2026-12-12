// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

// GitHub Pages: https://nicdun.github.io/simple-chess/
export default defineConfig({
  site: 'https://nicdun.github.io',
  base: '/simple-chess',
  trailingSlash: 'always',
  integrations: [svelte()],
});
