import { defineConfig } from 'astro/config';

// The site used to live under /en/ and /vi/; these pages send old links to the English page.
const OLD_LANGUAGES = ['en', 'vi'];
const OLD_PAGES = ['', 'about/', 'research/', 'projects/', 'blog/', 'series/', 'series/ocaml-from-zero/'];
const redirects = Object.fromEntries(
  OLD_LANGUAGES.flatMap((lang) => OLD_PAGES.map((page) => [`/${lang}/${page}`, `/${page}`])),
);

export default defineConfig({
  site: 'https://lykimq.github.io',
  trailingSlash: 'always',
  redirects,
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
    },
  },
});
