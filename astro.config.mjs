import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://lykimq.github.io',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
    },
  },
});
