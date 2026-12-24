// Shared by the content schema and the Projects page, which shows the groups in this order.
export const projectGroups = [
  'telecom', 'ai-tooling', 'mobile', 'desktop', 'games', 'libraries', 'learning', 'apps', 'past',
] as const;
export type ProjectGroup = (typeof projectGroups)[number];

// The current work is shown on the Research page, so the Projects page leaves it out.
export const researchGroup: ProjectGroup = 'telecom';
export const projectsPageGroups = projectGroups.filter((group) => group !== researchGroup);

// These groups show one full-row card per project; the others keep a grid of columns.
export const listGroups: ReadonlySet<ProjectGroup> = new Set(['mobile', 'desktop', 'ai-tooling', 'games']);

export const projectGroupText: Record<ProjectGroup, { title: string; lede: string }> = {
  telecom: {
    title: 'Télécom Paris',
    lede: 'Tools I work on at Télécom Paris, in the ACES team: model checking for multi-agent systems, simulation, proof-assistant infrastructure, Software Heritage and IoT.',
  },
  past: {
    title: 'Past projects',
    lede: 'Tezos from my years at Nomadic Labs and Marigold; KaSa from Inria and ENS Paris; Rainbow and CoLoR from my master internship and PhD.',
  },
  mobile: { title: 'Mobile apps', lede: 'Android apps, most of them offline with their own SQLite database; some still in development.' },
  desktop: { title: 'Desktop apps', lede: 'Python apps with a Qt window for my own use on Ubuntu.' },
  apps: { title: 'Web', lede: 'Web services and demos.' },
  games: {
    title: 'Games',
    lede: 'Small desktop puzzle games, written to try GUI and game libraries in OCaml and Rust.',
  },
  libraries: { title: 'Libraries and algorithms', lede: 'Reusable code, concurrency and systems designs.' },
  'ai-tooling': {
    title: 'AI coding setup',
    lede: 'Configuration for Claude Code: review agents, verification skills and git-safety hooks.',
  },
  learning: {
    title: 'Learning languages',
    lede: 'Exercises and small programs written while learning a language or a field.',
  },
};

// Projects of one family are shown together under the family name and its website, if it has one.
export type ProjectFamily = 'vitamin' | 'iot' | 'rocq' | 'herdsim' | 'swh';
export const projectFamilies: Record<ProjectFamily, { name: string; site?: string }> = {
  vitamin: { name: 'VITAMIN', site: 'https://vitamin-organisation.github.io/website/' },
  iot: { name: 'IoT' },
  rocq: { name: 'Rocq Prover', site: 'https://rocq-prover.org/' },
  herdsim: { name: 'Multi-agent simulation' },
  swh: { name: 'Software Heritage', site: 'https://www.softwareheritage.org/' },
};
