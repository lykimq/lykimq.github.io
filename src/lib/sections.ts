/** Main sections in menu order; SectionIcon draws one icon per path. */
export const sections = [
  { label: 'About', path: 'about' },
  { label: 'Research', path: 'research' },
  { label: 'Projects', path: 'projects' },
  { label: 'Skills', path: 'skills' },
  { label: 'Blog', path: 'blog' },
  { label: 'Tutorials', path: 'series' },
] as const;

export type SectionPath = (typeof sections)[number]['path'];
