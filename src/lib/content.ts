import { getCollection, type CollectionEntry, type CollectionKey } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;
export type SeriesPart = CollectionEntry<'series'>;
export type SeriesInfo = CollectionEntry<'seriesInfo'>;
export type SeriesWithParts = { series: SeriesInfo; parts: SeriesPart[] };
export type Project = CollectionEntry<'projects'>;
export type ProjectPage = CollectionEntry<'projectPages'>;
export type ProjectSubpage = CollectionEntry<'projectSubpages'>;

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

/** Visible pages of a projects collection, each with its project; fails the build when a file names no project. */
async function withProjects<P extends ProjectPage | ProjectSubpage>(
  pages: P[],
  projectIdOf: (page: P) => string,
): Promise<{ page: P; project: Project }[]> {
  const projectById = new Map((await getCollection('projects')).map((project) => [project.id, project]));
  // Drafts are checked too, so a wrong file name fails before the page is published.
  return pages.flatMap((page) => {
    const id = projectIdOf(page);
    const project = projectById.get(id);
    if (!project) throw new Error(`src/content/projects/${page.id}.md: no project with id "${id}" in projects.yaml`);
    return isVisible(page) ? [{ page, project }] : [];
  });
}

export async function getProjectPages(): Promise<{ page: ProjectPage; project: Project }[]> {
  return withProjects(await getCollection('projectPages'), (page) => page.id);
}

/** Visible sub pages (projects/<project-id>/<slug>.md) whose project page is visible, each with its project. */
export async function getProjectSubpages(): Promise<{ page: ProjectSubpage; project: Project }[]> {
  const [subpages, parents] = await Promise.all([getCollection('projectSubpages'), getCollection('projectPages')]);
  const projectIdOf = (page: ProjectSubpage) => entryPath(page.id).group ?? page.id;
  // A sub page links back to its project page, so it is built only with that page.
  for (const page of subpages) {
    const id = projectIdOf(page);
    if (!parents.some((parent) => parent.id === id)) {
      throw new Error(`src/content/projects/${page.id}.md: no project page src/content/projects/${id}.md`);
    }
  }
  const visibleParentIds = new Set(parents.filter(isVisible).map((parent) => parent.id));
  return (await withProjects(subpages, projectIdOf)).filter(({ project }) => visibleParentIds.has(project.id));
}

/** Ids of the projects whose page is visible, for links from the project cards. */
export async function getProjectPageIds(): Promise<Set<string>> {
  return new Set((await getCollection('projectPages', isVisible)).map((page) => page.id));
}

/** Every series with its visible parts, parts in file-name order. */
export async function getSeriesWithParts(): Promise<SeriesWithParts[]> {
  const [allSeries, allParts] = await Promise.all([getCollection('seriesInfo'), getCollection('series', isVisible)]);
  return allSeries.map((series) => ({
    series,
    parts: allParts.filter((part) => entryPath(part.id).group === series.id).sort((a, b) => a.id.localeCompare(b.id)),
  }));
}
