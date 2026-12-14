import type { HelpSearchResult, HelpSearchSection } from '../../types'

export function searchHelp(
  sections: readonly HelpSearchSection[],
  query: string,
): HelpSearchResult[] {
  const needle = query.trim().toLowerCase()

  if (!needle) return sections.map(({ id }) => ({ id, headings: [] }))

  const matches = (text: string) => text.toLowerCase().includes(needle)

  return sections
    .map(({ id, title, headings }) => ({
      id,
      isTitleMatch: matches(title),
      headings: headings.filter(matches),
    }))
    .filter(({ isTitleMatch, headings }) => isTitleMatch || headings.length > 0)
    .map(({ id, headings }) => ({ id, headings }))
}
