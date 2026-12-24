import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;
export type SeriesPart = CollectionEntry<'series'>;
export type SeriesInfo = CollectionEntry<'seriesInfo'>;
export type SeriesWithParts = { series: SeriesInfo; parts: SeriesPart[] };

const LOCALE = 'en-GB';

/** All entries of a data collection; fails the build when it is empty. */
export async function getDataCollection<C extends CollectionKey>(name: C): Promise<CollectionEntry<C>[]> {
  // A YAML syntax error in the file loader only warns and leaves the collection empty.
  const entries = await getCollection(name);
  if (entries.length === 0) {
    throw new Error(`Collection "${name}" is empty: check that src/data/${name}.yaml parses as YAML`);
  }
  return entries;
}

/** Site path of a page, with the trailing slash that astro.config.mjs requires. */
export function pagePath(...segments: string[]): string {
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`;
}

export const rssPath = '/rss.xml';

export function formatDate(date: Date): string {
  return date.toLocaleDateString(LOCALE, { year: 'numeric', month: 'short', day: 'numeric' });
}

// A common figure for adults reading prose on screen; code and tables read slower, so this errs short.
const WORDS_PER_MINUTE = 230;

/** Minutes to read a Markdown entry, rounded up, at least 1. */
export function readingMinutes(entry: { id: string; body?: string }): number {
  if (entry.body === undefined) throw new Error(`Content entry "${entry.id}" has no Markdown body to time`);
  const wordCount = entry.body.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
}

/** Formats "YYYY" or "YYYY-MM" for display; null means the job is ongoing. */
export function formatYearMonth(value: string | null, presentLabel: string): string {
  if (value === null) return presentLabel;
  const [year, month] = value.split('-');
  if (!month) return year;
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString(LOCALE, { year: 'numeric', month: 'short' });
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

/** Splits a Markdown entry id into its folders: "<slug>" for blog posts, "<series-id>/<slug>" for series parts. */
export function entryPath(id: string): { group: string | undefined; slug: string } {
  const parts = id.split('/');
  if (parts.length === 1) return { group: undefined, slug: parts[0] };
  if (parts.length === 2) return { group: parts[0], slug: parts[1] };
  throw new Error(`Content file "${id}" must sit at <slug>.md or <series-id>/<slug>.md`);
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  return byDateDesc(await getCollection('blog', isVisible));
}

/** Every series with its visible parts, parts in file-name order. */
export async function getSeriesWithParts(): Promise<SeriesWithParts[]> {
  const [allSeries, allParts] = await Promise.all([getCollection('seriesInfo'), getCollection('series', isVisible)]);
  return allSeries.map((series) => ({
    series,
    parts: allParts.filter((part) => entryPath(part.id).group === series.id).sort((a, b) => a.id.localeCompare(b.id)),
  }));
}
