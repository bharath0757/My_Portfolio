export const PROJECT_FILTERS = ['Cloud', 'AI', 'Full Stack', 'Frontend'];

export function matchesProject(filters, text, selected = 'All', query = '') {
  return (selected === 'All' || filters.includes(selected)) &&
    text.toLowerCase().includes(query.trim().toLowerCase());
}
