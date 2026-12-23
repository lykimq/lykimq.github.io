// Shared by the content schema and the About page, which shows the groups in this order.
export const collaboratorGroups = ['telecom', 'ens', 'phd'] as const;
export type CollaboratorGroup = (typeof collaboratorGroups)[number];

export const collaboratorGroupTitles: Record<CollaboratorGroup, string> = {
  telecom: 'Télécom Paris',
  ens: 'ENS Paris',
  phd: 'Master internship and PhD',
};
