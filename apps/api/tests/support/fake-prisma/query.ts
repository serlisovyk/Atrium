import { WORKSPACE_ROLE } from '@atrium/shared'
import { Prisma } from '@common/prisma'
import type { Args, Row } from './types'

const OPERATORS = ['equals', 'not', 'in', 'gt', 'gte', 'lt', 'lte']

const ROLE_ORDER: string[] = Object.values(WORKSPACE_ROLE)

export function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !(value instanceof Date)
}

function toComparable(value: unknown) {
  if (value instanceof Date) return value.getTime()

  return value as number | string
}

function isLess(actual: unknown, expected: unknown) {
  return toComparable(actual) < toComparable(expected)
}

function matchesOperator(
  row: Row,
  actual: unknown,
  operator: string,
  wanted: unknown,
) {
  const expected =
    isRow(wanted) && 'fieldReference' in wanted
      ? row[wanted.fieldReference as string]
      : wanted

  switch (operator) {
    case 'equals':
      return toComparable(actual) === toComparable(expected)
    case 'not':
      return actual !== expected
    case 'in':
      return (expected as unknown[]).includes(actual)
    case 'gt':
      return isLess(expected, actual)
    case 'gte':
      return !isLess(actual, expected)
    case 'lt':
      return isLess(actual, expected)
    default:
      return !isLess(expected, actual)
  }
}

function matchesField(row: Row, key: string, condition: unknown): boolean {
  const actual = row[key]

  if (condition === null) return (actual ?? null) === null

  if (!isRow(condition)) return actual === condition

  if (Array.isArray(actual) && isRow(condition.some)) {
    const wanted = condition.some

    return actual.some((item) => isRow(item) && matches(item, wanted))
  }

  const names = Object.keys(condition)

  if (names.every((name) => OPERATORS.includes(name))) {
    return names.every((name) => matchesOperator(row, actual, name, condition[name]))
  }

  return isRow(actual) && matches(actual, condition)
}

export function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (condition === undefined) return true

    if (key === 'OR') return (condition as Row[]).some((part) => matches(row, part))

    return matchesField(row, key, condition)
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

function projectRelation(value: unknown, nested: unknown): unknown {
  if (!isRow(nested)) return value

  if (Array.isArray(value)) {
    const items: unknown[] = value

    return items.map((item) => (isRow(item) ? project(item, nested) : item))
  }

  return isRow(value) ? project(value, nested) : value
}

export function project(row: Row, select?: Row): Row {
  if (!select) return row

  return Object.fromEntries(
    Object.entries(select)
      .filter(([, wanted]) => wanted)
      .map(([key, wanted]) => {
        const value = row[key]
        const nested = isRow(wanted) ? wanted.select : undefined

        const projected = projectRelation(value, nested)

        return [key, projected]
      }),
  )
}

function compare(field: string, direction: unknown, first: Row, second: Row) {
  const [one, two] =
    field === 'role'
      ? [
          ROLE_ORDER.indexOf(first[field] as string),
          ROLE_ORDER.indexOf(second[field] as string),
        ]
      : [toComparable(first[field]), toComparable(second[field])]

  const order = one < two ? -1 : Number(one > two)

  if (direction === 'desc') return -order

  return order
}

export function sortRows(rows: Row[], orderBy: Args['orderBy']) {
  const keys = ([] as Row[]).concat(orderBy ?? [])

  return rows.toSorted((first, second) => {
    for (const key of keys) {
      const [field = '', direction] = Object.entries(key)[0] ?? []
      const order = compare(field, direction, first, second)

      if (order !== 0) return order
    }

    return 0
  })
}

export function createError(code: string, message: string) {
  return new Prisma.PrismaClientKnownRequestError(message, {
    code,
    clientVersion: 'test',
  })
}

export function applyData(row: Row, data: Row) {
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue

    row[key] =
      isRow(value) && 'increment' in value
        ? (row[key] as number) + (value.increment as number)
        : value
  }
}
