import { findRelation, readRelation, requireRelation } from '../relations'
import type { ModelName } from '../schema'
import type { Relation, Row } from './types'
import { isRow, matches } from './where'

function relatedRows(relation: Relation, row: Row, wanted: unknown) {
  const related = readRelation(relation, row)

  const items = Array.isArray(related) ? related : []

  if (!isRow(wanted) || !isRow(wanted.where)) return items

  const { where } = wanted

  return items.filter((item) => matches(relation.target, item, where))
}

function countRelations(model: ModelName, row: Row, wanted: unknown): Row {
  const select = isRow(wanted) && isRow(wanted.select) ? wanted.select : {}

  return Object.fromEntries(
    Object.entries(select).map(([name, nested]) => [
      name,
      relatedRows(requireRelation(model, name), row, nested).length,
    ]),
  )
}

function projectRelation(relation: Relation, row: Row, wanted: unknown) {
  const select = isRow(wanted) && isRow(wanted.select) ? wanted.select : undefined

  if (relation.kind === 'many') {
    return relatedRows(relation, row, wanted).map((item) =>
      project(relation.target, item, select),
    )
  }

  const related = readRelation(relation, row)

  if (!isRow(related)) return null

  return project(relation.target, related, select)
}

function readField(model: ModelName, row: Row, key: string, wanted: unknown) {
  if (key === '_count') return countRelations(model, row, wanted)

  const relation = findRelation(model, key)

  if (!relation) return row[key]

  return projectRelation(relation, row, wanted)
}

export function project(model: ModelName, row: Row, select?: Row): Row {
  if (!select) return row

  return Object.fromEntries(
    Object.entries(select)
      .filter(([, wanted]) => wanted)
      .map(([key, wanted]) => [key, readField(model, row, key, wanted)]),
  )
}
