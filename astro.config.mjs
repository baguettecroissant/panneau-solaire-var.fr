import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://panneau-solaire-du-var.fr',
  output: 'static',
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap()],
  trailingSlash: 'ignore',
});
