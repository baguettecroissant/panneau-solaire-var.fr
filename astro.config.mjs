import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://panneau-solaire-var.fr',
  output: 'static',
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap()],
  trailingSlash: 'ignore',
});
