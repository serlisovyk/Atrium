import type { ComboboxFieldOption } from '@ui/types'

export function filterOptions(
  options: readonly ComboboxFieldOption[],
  query: string,
) {
  const needle = query.trim().toLowerCase()

  if (!needle) return options

  return options.filter(({ label }) => label.toLowerCase().includes(needle))
}
