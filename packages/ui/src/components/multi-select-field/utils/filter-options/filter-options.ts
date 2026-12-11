import type { MultiSelectOption } from '@ui/types'

export function filterOptions(options: readonly MultiSelectOption[], query: string) {
  const needle = query.trim().toLowerCase()

  if (!needle) return options

  return options.filter(({ text }) => text.toLowerCase().includes(needle))
}
