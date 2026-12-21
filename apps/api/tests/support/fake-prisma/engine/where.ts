import { findRelation, readRelation } from '../relations'
import type { ModelName } from '../schema'
import type { Relation, Row } from './types'

const COMPARISONS = ['gt', 'gte', 'lt', 'lte']

const OPERATORS = ['equals', 'not', 'in', 'contains', 'mode', ...COMPARISONS]

export function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !(value instanceof Date)
}

function toRows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter(isRow) : []
}

function normalize(value: unknown) {
  return value instanceof Date ? value.getTime() : value
}

export function compareValues(first: unknown, second: unknown): number {
  const one = normalize(first)
  const two = normalize(second)

  if (typeof one === 'number' && typeof two === 'number') {
    return Math.sign(one - two)
  }

  const [left, right] = [String(one), String(two)]

  if (left < right) return -1

  return left > right ? 1 : 0
}

function matchesOperator(
  row: Row,
  actual: unknown,
  operator: string,
  wanted: unknown,
) {
  const expected =
    isRow(wanted) && typeof wanted.fieldReference === 'string'
      ? row[wanted.fieldReference]
      : wanted

  if (COMPARISONS.includes(operator) && (actual === null || actual === undefined)) {
    return false
  }

  switch (operator) {
    case 'mode':
      return true
    case 'contains':
      return String(actual)
        .toLowerCase()
        .includes(
          String(expected)
            .toLowerCase()
            .replaceAll(/\\([\\%_])/g, '$1'),
        )
    case 'equals':
      return normalize(actual) === normalize(expected)
    case 'not':
      return normalize(actual ?? null) !== normalize(expected ?? null)
    case 'in':
      return Array.isArray(expected) && expected.includes(actual)
    case 'gt':
      return compareValues(actual, expected) > 0
    case 'gte':
      return compareValues(actual, expected) >= 0
    case 'lt':
      return compareValues(actual, expected) < 0
    default:
      return compareValues(actual, expected) <= 0
  }
}

function readJsonPath(value: unknown, path: unknown[]): unknown {
  return path.reduce(
    (current, name) => (isRow(current) ? current[String(name)] : undefined),
    value,
  )
}

function matchesRelation(relation: Relation, row: Row, condition: unknown) {
  const related = readRelation(relation, row)

  if (condition === null) return related === null

  if (!isRow(condition)) return false

  if (Array.isArray(related)) {
    const { some } = condition

    return (
      isRow(some) && related.some((item) => matches(relation.target, item, some))
    )
  }

  return related !== null && matches(relation.target, related, condition)
}

function matchesField(
  model: ModelName,
  row: Row,
  key: string,
  condition: unknown,
): boolean {
  const relation = findRelation(model, key)

  if (relation) return matchesRelation(relation, row, condition)

  const actual = row[key]

  if (condition === null) return (actual ?? null) === null

  if (condition instanceof Date) return normalize(actual) === condition.getTime()

  if (!isRow(condition)) return actual === condition

  if (Array.isArray(condition.path)) {
    const jsonValue = readJsonPath(actual, condition.path)

    return matchesOperator(row, jsonValue, 'equals', condition.equals)
  }

  const names = Object.keys(condition)

  if (!names.every((name) => OPERATORS.includes(name))) {
    throw new Error(`The fake has no condition ${key} on ${model}`)
  }

  return names.every((name) => matchesOperator(row, actual, name, condition[name]))
}

export function matches(model: ModelName, row: Row, where: Row): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (condition === undefined) return true

    if (key === 'OR') {
      return toRows(condition).some((part) => matches(model, row, part))
    }

    if (key === 'AND') {
      return toRows(condition).every((part) => matches(model, row, part))
    }

    return matchesField(model, row, key, condition)
  })
}

export function flattenCompoundKeys(where: Row = {}): Row {
  return Object.fromEntries(
    Object.entries(where).flatMap(([key, value]) => {
      if (key.includes('_') && isRow(value)) return Object.entries(value)

      return [[key, value]]
    }),
  )
}
