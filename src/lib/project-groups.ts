// Shared by the content schema and the Projects page, which shows the groups in this order.
export const projectGroups = ['telecom', 'past-research', 'mobile', 'apps', 'libraries', 'learning'] as const;
export type ProjectGroup = (typeof projectGroups)[number];

// Projects of one family are shown together under the family name and its website.
export const projectFamilies = {
  vitamin: { name: 'VITAMIN', site: 'https://vitamin.r2.enst.fr/' },
} as const;
export type ProjectFamily = keyof typeof projectFamilies;
