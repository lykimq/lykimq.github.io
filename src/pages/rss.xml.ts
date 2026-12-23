import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../site';
import { entryPath, getBlogPosts, pagePath } from '../lib/content';

function requireSite(url: URL | undefined): URL {
  if (!url) throw new Error('RSS needs `site` set in astro.config.mjs to build absolute links');
  return url;
}

export async function GET(context: APIContext) {
  const posts = await getBlogPosts();
  return rss({
    title: `${site.name} · Blog`,
    description: site.blogDescription,
    site: requireSite(context.site),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: pagePath('blog', entryPath(post.id).slug),
    })),
    customData: '<language>en</language>',
  });
}
