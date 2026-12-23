import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../../site';
import { langPaths, parseLang, translator } from '../../i18n/ui';
import { entryPath, getBlogPosts, pagePath } from '../../lib/content';

export const getStaticPaths = langPaths;

function requireSite(url: URL | undefined): URL {
  if (!url) throw new Error('RSS needs `site` set in astro.config.mjs to build absolute links');
  return url;
}

export async function GET(context: APIContext) {
  const lang = parseLang(context.params.lang);
  const t = translator(lang);
  const posts = await getBlogPosts(lang);
  return rss({
    title: `${site.name[lang]} · ${t('blog.title')}`,
    description: t('blog.lede'),
    site: requireSite(context.site),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: pagePath(lang, 'blog', entryPath(post.id).slug),
    })),
    customData: `<language>${lang}</language>`,
  });
}
