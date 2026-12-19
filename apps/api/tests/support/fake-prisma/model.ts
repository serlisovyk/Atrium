import { vi } from 'vitest'
import {
  applyData,
  createError,
  flattenCompoundKeys,
  matches,
  project,
  sortRows,
} from './query'
import type { Args, CreateManyArgs, ModelOptions, Row } from './types'

export function createModel(options: ModelOptions) {
  const { unique, defaults, enrich, onDelete } = options
  const rows = options.rows as Row[]

  function withRelations(row: Row) {
    if (!enrich) return row

    return enrich(row)
  }

  function read(row: Row, select?: Row) {
    return project(withRelations(row), select)
  }

  function find(where?: Row) {
    const filter = flattenCompoundKeys(where)

    return rows.filter((row) => matches(withRelations(row), filter))
  }

  function isTaken(data: Row, except?: Row) {
    return unique.some((fields) =>
      rows.some(
        (row) =>
          row !== except && fields.every((field) => row[field] === data[field]),
      ),
    )
  }

  const remove = (row: Row) => {
    const index = rows.indexOf(row)

    if (index === -1) return

    rows.splice(index, 1)
    onDelete?.(row)
  }

  return {
    create: vi.fn(({ data = {}, select }: Args) => {
      const row = { ...defaults(), ...data }

      if (isTaken(row)) {
        return Promise.reject(createError('P2002', 'Unique constraint failed'))
      }

      rows.push(row)

      return Promise.resolve(read(row, select))
    }),
    createMany: vi.fn(({ data = [], skipDuplicates }: CreateManyArgs) => {
      const added = data
        .map((item) => ({ ...defaults(), ...item }))
        .filter((row) => !skipDuplicates || !isTaken(row))

      rows.push(...added)

      return Promise.resolve({ count: added.length })
    }),
    createManyAndReturn: vi.fn(({ data = [], select }: CreateManyArgs) => {
      const added = data.map((item) => ({ ...defaults(), ...item }))

      rows.push(...added)

      return Promise.resolve(added.map((row) => read(row, select)))
    }),
    findUnique: vi.fn(({ where, select }: Args) => {
      const [row] = find(where)

      if (!row) return Promise.resolve(null)

      return Promise.resolve(read(row, select))
    }),
    findFirst: vi.fn(({ where, select, orderBy }: Args) => {
      const [row] = sortRows(find(where), orderBy)

      if (!row) return Promise.resolve(null)

      return Promise.resolve(read(row, select))
    }),
    findMany: vi.fn(({ where, select, orderBy, skip = 0, take }: Args) => {
      const sorted = sortRows(find(where).map(withRelations), orderBy)

      const page = sorted.slice(skip, take === undefined ? undefined : skip + take)

      return Promise.resolve(page.map((row) => read(row, select)))
    }),
    count: vi.fn(({ where }: Args) => Promise.resolve(find(where).length)),
    groupBy: vi.fn(({ where, by = [], _sum }: Args) => {
      const groups = new Map<string, { values: Row; rows: Row[] }>()

      for (const row of find(where)) {
        const values = Object.fromEntries(by.map((field) => [field, row[field]]))
        const name = JSON.stringify(values)

        groups.set(name, { values, rows: [...(groups.get(name)?.rows ?? []), row] })
      }

      return Promise.resolve(
        [...groups.values()].map(({ values, rows: members }) => ({
          ...values,
          _count: { _all: members.length },
          _sum: Object.fromEntries(
            Object.keys(_sum ?? {}).map((field) => [
              field,
              members.reduce((total, row) => total + Number(row[field]), 0),
            ]),
          ),
        })),
      )
    }),
    aggregate: vi.fn(({ where, _sum }: Args) =>
      Promise.resolve({
        _sum: Object.fromEntries(
          Object.keys(_sum ?? {}).map((field) => {
            const found = find(where)

            if (found.length === 0) return [field, null]

            return [
              field,
              found.reduce((total, row) => total + Number(row[field]), 0),
            ]
          }),
        ),
      }),
    ),
    update: vi.fn(({ where, data = {}, select }: Args) => {
      const [row] = find(where)

      if (!row) return Promise.reject(createError('P2025', 'Record not found'))

      if (isTaken({ ...row, ...data }, row)) {
        return Promise.reject(createError('P2002', 'Unique constraint failed'))
      }

      applyData(row, data)

      return Promise.resolve(read(row, select))
    }),
    updateMany: vi.fn(({ where, data = {} }: Args) => {
      const found = find(where)

      for (const row of found) applyData(row, data)

      return Promise.resolve({ count: found.length })
    }),
    delete: vi.fn(({ where }: Args) => {
      const [row] = find(where)

      if (!row) return Promise.reject(createError('P2025', 'Record not found'))

      remove(row)

      return Promise.resolve(row)
    }),
    deleteMany: vi.fn(({ where }: Args) => {
      const found = find(where)

      for (const row of found) remove(row)

      return Promise.resolve({ count: found.length })
    }),
  }
}
