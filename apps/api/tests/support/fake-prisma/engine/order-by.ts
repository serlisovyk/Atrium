import { TASK_PRIORITY } from '@atrium/shared'
import { ROLE_ORDER } from '@tests/support/constants'
import { findRelation, readRelation } from '../relations'
import type { ModelName } from '../schema'
import type { Args, Row } from './types'
import { compareValues, isRow } from './where'

const PRIORITY_ORDER: string[] = Object.values(TASK_PRIORITY)

function isEmpty(value: unknown) {
  return value === null || value === undefined
}

function weightOf(field: string, row: Row) {
  if (field === 'role') return ROLE_ORDER.findIndex((role) => role === row[field])

  if (field === 'priority') return PRIORITY_ORDER.indexOf(String(row[field]))

  return row[field]
}

function compareRelated(
  model: ModelName,
  field: string,
  direction: Row,
  rows: [Row, Row],
): number {
  const relation = findRelation(model, field)

  if (!relation) throw new Error(`The fake cannot order ${model} by ${field}`)

  const [nested = '', nestedDirection] = Object.entries(direction)[0] ?? []

  const [first, second] = rows.map((row) => {
    const related = readRelation(relation, row)

    return isRow(related) ? related : {}
  })

  return compare(relation.target, nested, nestedDirection, [
    first ?? {},
    second ?? {},
  ])
}

function compare(
  model: ModelName,
  field: string,
  direction: unknown,
  rows: [Row, Row],
): number {
  if (isRow(direction) && !('sort' in direction)) {
    return compareRelated(model, field, direction, rows)
  }

  const { sort, nulls } = isRow(direction)
    ? direction
    : { sort: direction, nulls: '' }

  const [first, second] = rows

  if (nulls && (isEmpty(first[field]) || isEmpty(second[field]))) {
    const order = Number(isEmpty(first[field])) - Number(isEmpty(second[field]))

    return nulls === 'last' ? order : -order
  }

  const order = compareValues(weightOf(field, first), weightOf(field, second))

  return sort === 'desc' ? -order : order
}

export function sortRows(model: ModelName, rows: Row[], orderBy: Args['orderBy']) {
  const keys = [orderBy ?? []].flat()

  return rows.toSorted((first, second) => {
    for (const key of keys) {
      const [field = '', direction] = Object.entries(key)[0] ?? []
      const order = compare(model, field, direction, [first, second])

      if (order !== 0) return order
    }

    return 0
  })
}
