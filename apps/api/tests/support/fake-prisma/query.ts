import { TASK_PRIORITY, WORKSPACE_ROLE } from '@atrium/shared'
import { Prisma } from '@common/prisma'
import type { Args, Row } from './types'

const OPERATORS = [
  'equals',
  'not',
  'in',
  'gt',
  'gte',
  'lt',
  'lte',
  'contains',
  'mode',
]

const ROLE_ORDER: string[] = Object.values(WORKSPACE_ROLE)

const PRIORITY_ORDER: string[] = Object.values(TASK_PRIORITY)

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

  const isComparison = ['gt', 'gte', 'lt', 'lte'].includes(operator)

  if (isComparison && (actual === null || actual === undefined)) return false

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
      return toComparable(actual) === toComparable(expected)
    case 'not':
      return (actual ?? null) !== (expected ?? null)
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

function readJsonPath(value: unknown, path: unknown[]): unknown {
  return path.reduce<unknown>(
    (current, name) => (isRow(current) ? current[String(name)] : undefined),
    value,
  )
}

function matchesField(row: Row, key: string, condition: unknown): boolean {
  const actual = row[key]

  if (condition === null) return (actual ?? null) === null

  if (!isRow(condition)) return actual === condition

  if (Array.isArray(actual) && isRow(condition.some)) {
    const wanted = condition.some

    return actual.some((item) => isRow(item) && matches(item, wanted))
  }

  if (Array.isArray(condition.path)) {
    const found = readJsonPath(actual, condition.path)

    return matchesOperator(row, found, 'equals', condition.equals)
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

    if (key === 'AND') {
      return (condition as Row[]).every((part) => matches(row, part))
    }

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

function countRelations(row: Row, select: Row): Row {
  return Object.fromEntries(
    Object.entries(select).map(([relation, wanted]) => {
      const items = (row[relation] as Row[] | undefined) ?? []
      const where = isRow(wanted) && isRow(wanted.where) ? wanted.where : {}

      return [relation, items.filter((item) => matches(item, where)).length]
    }),
  )
}

export function project(row: Row, select?: Row): Row {
  if (!select) return row

  return Object.fromEntries(
    Object.entries(select)
      .filter(([, wanted]) => wanted)
      .map(([key, wanted]) => {
        if (key === '_count' && isRow(wanted) && isRow(wanted.select)) {
          return [key, countRelations(row, wanted.select)]
        }

        const value = row[key]
        const nested = isRow(wanted) ? wanted.select : undefined

        const projected = projectRelation(value, nested)

        return [key, projected]
      }),
  )
}

function isEmpty(value: unknown) {
  return value === null || value === undefined
}

function weightOf(field: string, row: Row) {
  if (field === 'role') return ROLE_ORDER.indexOf(row[field] as string)

  if (field === 'priority') return PRIORITY_ORDER.indexOf(row[field] as string)

  return toComparable(row[field])
}

function compare(
  field: string,
  direction: unknown,
  first: Row,
  second: Row,
): number {
  if (isRow(direction) && !('sort' in direction)) {
    const [nested = '', nestedDirection] = Object.entries(direction)[0] ?? []

    return compare(
      nested,
      nestedDirection,
      first[field] as Row,
      second[field] as Row,
    )
  }

  const { sort, nulls } = isRow(direction)
    ? direction
    : { sort: direction, nulls: '' }

  if (nulls && (isEmpty(first[field]) || isEmpty(second[field]))) {
    const order = Number(isEmpty(first[field])) - Number(isEmpty(second[field]))

    return nulls === 'last' ? order : -order
  }

  const [one, two] = [weightOf(field, first), weightOf(field, second)]

  const order = one < two ? -1 : Number(one > two)

  if (sort === 'desc') return -order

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
