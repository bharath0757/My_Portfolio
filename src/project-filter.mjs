export const PROJECT_FILTERS = ['Cloud', 'AI', 'Full Stack', 'Frontend'];

export const COLLECTION_GROUPS = [
  ['application', 'Applications & prototypes', 'Larger builds, with their current scope and delivery status.'],
  ['exercise', 'Learning exercises', 'Small, focused implementations used to practise the fundamentals.'],
  ['experiment', 'Incomplete & documented experiments', 'Early work and missing implementations, kept visible with their limitations.']
];

export function projectGroup(project) {
  if (project.collectionGroup) return project.collectionGroup;
  if (/incomplete|documentation only|readme only|planning|in progress/i.test(project.status)) return 'experiment';
  if (/exercise|tutorial/i.test(project.status)) return 'exercise';
  return 'application';
}

export function matchesProject(filters, text, selected = 'All', query = '') {
  return (selected === 'All' || filters.includes(selected)) &&
    text.toLowerCase().includes(query.trim().toLowerCase());
}
