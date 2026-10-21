export function matchesAchievement(category, text, selected, query) {
  return (selected === 'All' || category === selected) && text.toLowerCase().includes(query.trim().toLowerCase());
}
