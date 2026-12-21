import type { Row } from './types'
import { isRow } from './where'

export function applyData(row: Row, data: Row) {
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue

    const current = row[key]

    const increment = isRow(value) ? value.increment : undefined

    const isIncrement = typeof increment === 'number' && typeof current === 'number'

    row[key] = isIncrement ? current + increment : value
  }
}
