import { defineCollection, reference, z } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { projectFamilies, projectGroups, type ProjectFamily } from './lib/project-groups';
import { collaboratorGroups } from './lib/collaborator-groups';

// An empty visible sentence is a data mistake, so it fails the build.
const text = z.string().min(1);
// YAML reads a bare 2008 as a number, so coerce before checking the format.
const yearMonth = z.coerce.string().regex(/^\d{4}(-\d{2})?$/, 'use YYYY or YYYY-MM');
const link = z.object({ label: text, url: z.string() });

const yaml = (name: string) => file(`src/data/${name}.yaml`);

const experience = defineCollection({
  loader: yaml('experience'),
  schema: z.object({
    org: z.string(),
    orgUrl: z.string().url().optional(),
    orgAbout: text.optional(),
    role: text,
    start: yearMonth,
    end: yearMonth.nullable(),
    place: text,
    workMode: z.enum(['On site', 'Hybrid', 'Fully remote']).optional(),
    summary: text.optional(),
    highlights: z.array(z.union([
      text,
      z.object({
        text,
        links: z.array(z.object({ label: z.string(), url: z.string().url() })).min(1),
      }),
    ])).default([]),
  }),
});

const education = defineCollection({
  loader: yaml('education'),
  schema: z.object({
    school: z.string(),
    schoolAbout: text.optional(),
    degree: text,
    place: text.optional(),
    start: yearMonth,
    end: yearMonth,
    note: text.optional(),
    stages: z.array(z.object({
      org: z.string(),
      orgAbout: text.optional(),
      place: text,
      start: yearMonth,
      end: yearMonth,
    })).default([]),
  }),
});

const publications = defineCollection({
  loader: yaml('publications'),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()).min(1),
    venue: z.string(),
    year: z.number().int(),
    kind: z.enum(['paper', 'abstract', 'thesis', 'report']),
    links: z.array(link).default([]),
  }),
});

const talks = defineCollection({
  loader: yaml('talks'),
  schema: z.object({
    title: z.string(),
    event: z.string(),
    place: z.string(),
    date: z.coerce.date(),
    slides: z.string().optional(),
  }),
});

const events = defineCollection({
  loader: yaml('events'),
  schema: z.object({
    name: z.string(),
    full: z.string(),
    date: z.coerce.date(),
    place: z.string(),
    url: z.string().url().optional(),
  }),
});

const collaborators = defineCollection({
  loader: yaml('collaborators'),
  schema: z.object({
    people: z.array(z.object({ name: z.string(), url: z.string().url() })).min(1),
    group: z.enum(collaboratorGroups),
    role: text.optional(),
    projects: z.array(reference('projects')).default([]),
    links: z.array(link).default([]),
  }),
});

const projects = defineCollection({
  loader: yaml('projects'),
  schema: z.object({
    name: z.string(),
    desc: text,
    group: z.enum(projectGroups),
    family: z.enum(Object.keys(projectFamilies) as [ProjectFamily, ...ProjectFamily[]]).optional(),
    role: text.optional(),
    status: text.optional(),
    languages: z.array(z.string()).min(1),
    platform: z.string().optional(),
    year: z.number().int(),
    since: z.coerce.string().regex(/^\d{4}-\d{2}$/, 'since must be YYYY-MM').optional(),
    repo: z.string().url().optional(),
    site: z.string().url().optional(),
    pypi: z.string().regex(/^[A-Za-z0-9._-]+$/, 'pypi must be a package name').optional(),
    post: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'post must be a blog slug').optional(),
    private: z.boolean().default(false),
    featured: z.boolean().default(false),
    features: z.array(text).default([]),
    directions: z.array(z.object({
      name: z.string(),
      desc: text,
      repo: z.string().url().optional(),
    })).default([]),
  }),
});

const seriesInfo = defineCollection({
  loader: yaml('series'),
  schema: z.object({ title: text, desc: text, language: z.string() }),
});

const post = z.object({
  title: z.string(),
  description: z.string(),
  date: z.coerce.date(),
  // Tags become URLs (/blog/tags/<tag>/), so they are lowercase words joined by dashes.
  tags: z.array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'tags are lowercase-with-dashes')).default([]),
  draft: z.boolean().default(false),
});

// Files live at blog/<slug>.md.
const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/blog' }),
  schema: post,
});

// Files live at series/<series-id>/<NN-slug>.md; NN sets the reading order.
const series = defineCollection({
  loader: glob({ pattern: '*/*.md', base: 'src/content/series' }),
  schema: post,
});

// Files live at projects/<project-id>.md, one living page per project in projects.yaml, which gives its
// name, description and links; `updated` is the date of the last real change to the text.
const projectPages = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/projects' }),
  schema: z.object({
    updated: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

// Files live at projects/<project-id>/<slug>.md and show at /projects/<project-id>/<slug>/, linked from the
// project page by `label`, such as a user guide kept apart from the technical page.
const projectSubpages = defineCollection({
  loader: glob({ pattern: '*/*.md', base: 'src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    label: z.string(),
    updated: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = {
  experience, education, publications, talks, events, collaborators, projects, projectPages, projectSubpages,
  seriesInfo, blog, series,
};
