import type { Named } from '../types'

export function toNameKey(name: string): string {
  return name.toLowerCase()
}

export function filterByName<Row extends Named>(
  rows: readonly Row[],
  name: string,
): Row[] {
  const nameKey = toNameKey(name.trim())

  return rows.filter((row) => toNameKey(row.name.trim()) === nameKey)
}
