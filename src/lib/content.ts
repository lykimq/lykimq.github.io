import { getCollection, type CollectionEntry } from 'astro:content';
import { getRelativeLocaleUrl } from 'astro:i18n';
import { parseLang, type Lang } from '../i18n/ui';

export type BlogPost = CollectionEntry<'blog'>;
export type SeriesPart = CollectionEntry<'series'>;
export type SeriesInfo = CollectionEntry<'seriesInfo'>;
export type SeriesWithParts = { series: SeriesInfo; parts: SeriesPart[] };

const locales: Record<Lang, string> = { en: 'en-GB', vi: 'vi-VN' };

/** Site path of a page in one language, following the i18n routing in astro.config.mjs. */
export function pagePath(lang: Lang, ...segments: string[]): string {
  return getRelativeLocaleUrl(lang, segments.join('/'));
}

export function rssPath(lang: Lang): string {
  return `/${lang}/rss.xml`;
}

export function formatDate(date: Date, lang: Lang): string {
  return date.toLocaleDateString(locales[lang], { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Formats "YYYY" or "YYYY-MM" for display; null means the job is ongoing. */
export function formatYearMonth(value: string | null, lang: Lang, presentLabel: string): string {
  if (value === null) return presentLabel;
  const [year, month] = value.split('-');
  if (!month) return year;
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString(locales[lang], { year: 'numeric', month: 'short' });
}

/** Newest first; YYYY and YYYY-MM strings sort correctly as text. */
export function byStartDesc<T extends { data: { start: string } }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => b.data.start.localeCompare(a.data.start));
}

export function byDateDesc<T extends { data: { date: Date } }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

// Drafts show in `astro dev` so they can be previewed, never in the published build.
const isVisible = (entry: { data: { draft: boolean } }) => import.meta.env.DEV || !entry.data.draft;

/**
 * Splits a Markdown entry id into its folders: "<lang>/<slug>" for blog posts,
 * "<series-id>/<lang>/<slug>" for series parts.
 */
export function entryPath(id: string): { group: string | undefined; lang: Lang; slug: string } {
  const parts = id.split('/');
  if (parts.length === 2) return { group: undefined, lang: parseLang(parts[0]), slug: parts[1] };
  if (parts.length === 3) return { group: parts[0], lang: parseLang(parts[1]), slug: parts[2] };
  throw new Error(`Content file "${id}" must sit at <lang>/<slug>.md or <series-id>/<lang>/<slug>.md`);
}

/** The entry in `candidates` with the same file name, i.e. the translation of `slug`. */
export function findBySlug<T extends { id: string }>(candidates: T[], slug: string): T | undefined {
  return candidates.find((entry) => entryPath(entry.id).slug === slug);
}

export async function getBlogPosts(lang: Lang): Promise<BlogPost[]> {
  const posts = await getCollection('blog', (post) => isVisible(post) && entryPath(post.id).lang === lang);
  return byDateDesc(posts);
}

/** Every series with its visible parts in one language, parts in file-name order. */
export async function getSeriesWithParts(lang: Lang): Promise<SeriesWithParts[]> {
  const [allSeries, allParts] = await Promise.all([
    getCollection('seriesInfo'),
    getCollection('series', (part) => isVisible(part) && entryPath(part.id).lang === lang),
  ]);
  return allSeries.map((series) => ({
    series,
    parts: allParts.filter((part) => entryPath(part.id).group === series.id).sort((a, b) => a.id.localeCompare(b.id)),
  }));
}
