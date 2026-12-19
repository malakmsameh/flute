export function catalogUrlForPreferences(learningLevel, categoryIds) {
  const query = new URLSearchParams()
  if (learningLevel) query.set('level', learningLevel)
  categoryIds.forEach((id) => query.append('category_ids[]', String(id)))
  return `/courses?${query.toString()}`
}
