import { randomUUID } from 'node:crypto'
import { vi } from 'vitest'
import { MODELS, rowsOf, type ModelName } from '../schema'
import { applyData } from './data'
import { deleteRows } from './delete'
import { createError, NOT_FOUND, UNIQUE_VIOLATION } from './errors'
import { sortRows } from './order-by'
import { project } from './select'
import type { Args, CreateManyArgs, GeneratedField, ModelConfig, Row } from './types'
import { flattenCompoundKeys, matches } from './where'

function generate(fields: GeneratedField[] = []): Row {
  const now = new Date()

  const values = { id: randomUUID(), createdAt: now, updatedAt: now }

  return Object.fromEntries(fields.map((field) => [field, values[field]]))
}

function settle<Result>(run: () => Result) {
  return new Promise<Result>((resolve) => {
    resolve(run())
  })
}

function sumOf(rows: Row[], field: string) {
  return rows.reduce((total, row) => total + Number(row[field]), 0)
}

export function createModel(name: ModelName) {
  const config: ModelConfig = MODELS[name]
  const rows = rowsOf(name)

  function build(data: Row = {}): Row {
    return { ...generate(config.generate), ...config.defaults?.(), ...data }
  }

  function read(row: Row, select?: Row) {
    return project(name, row, select)
  }

  function find(where?: Row) {
    const filter = flattenCompoundKeys(where)

    return rows.filter((row) => matches(name, row, filter))
  }

  function isTaken(data: Row, except?: Row) {
    return config.unique.some((fields) =>
      rows.some(
        (row) =>
          row !== except &&
          fields.every(
            (field) => data[field] !== null && row[field] === data[field],
          ),
      ),
    )
  }

  return {
    create: vi.fn(({ data, select }: Args) => {
      const row = build(data)

      if (isTaken(row)) {
        return Promise.reject(
          createError(UNIQUE_VIOLATION, 'Unique constraint failed'),
        )
      }

      rows.push(row)

      return Promise.resolve(read(row, select))
    }),
    createMany: vi.fn(({ data = [], skipDuplicates }: CreateManyArgs) => {
      const added = data
        .map((item) => build(item))
        .filter((row) => !skipDuplicates || !isTaken(row))

      rows.push(...added)

      return Promise.resolve({ count: added.length })
    }),
    createManyAndReturn: vi.fn(({ data = [], select }: CreateManyArgs) => {
      const added = data.map((item) => build(item))

      rows.push(...added)

      return Promise.resolve(added.map((row) => read(row, select)))
    }),
    findUnique: vi.fn(({ where, select }: Args) => {
      const [row] = find(where)

      return Promise.resolve(row ? read(row, select) : null)
    }),
    findFirst: vi.fn(({ where, select, orderBy }: Args) => {
      const [row] = sortRows(name, find(where), orderBy)

      return Promise.resolve(row ? read(row, select) : null)
    }),
    findMany: vi.fn(({ where, select, orderBy, skip = 0, take }: Args) => {
      const sorted = sortRows(name, find(where), orderBy)

      const page = sorted.slice(skip, take === undefined ? undefined : skip + take)

      return Promise.resolve(page.map((row) => read(row, select)))
    }),
    count: vi.fn(({ where }: Args) => Promise.resolve(find(where).length)),
    groupBy: vi.fn(({ where, by = [], _sum = {} }: Args) => {
      const groups = new Map<string, { values: Row; rows: Row[] }>()

      for (const row of find(where)) {
        const values = Object.fromEntries(by.map((field) => [field, row[field]]))
        const key = JSON.stringify(values)

        groups.set(key, { values, rows: [...(groups.get(key)?.rows ?? []), row] })
      }

      return Promise.resolve(
        [...groups.values()].map(({ values, rows: members }) => ({
          ...values,
          _count: { _all: members.length },
          _sum: Object.fromEntries(
            Object.keys(_sum).map((field) => [field, sumOf(members, field)]),
          ),
        })),
      )
    }),
    aggregate: vi.fn(({ where, _sum = {} }: Args) => {
      const matchingRows = find(where)

      return Promise.resolve({
        _sum: Object.fromEntries(
          Object.keys(_sum).map((field) => [
            field,
            matchingRows.length === 0 ? null : sumOf(matchingRows, field),
          ]),
        ),
      })
    }),
    update: vi.fn(({ where, data = {}, select }: Args) => {
      const [row] = find(where)

      if (!row) return Promise.reject(createError(NOT_FOUND, 'Record not found'))

      if (isTaken({ ...row, ...data }, row)) {
        return Promise.reject(
          createError(UNIQUE_VIOLATION, 'Unique constraint failed'),
        )
      }

      applyData(row, data)

      return Promise.resolve(read(row, select))
    }),
    updateMany: vi.fn(({ where, data = {} }: Args) => {
      const matchingRows = find(where)

      for (const row of matchingRows) applyData(row, data)

      return Promise.resolve({ count: matchingRows.length })
    }),
    delete: vi.fn(({ where }: Args) =>
      settle(() => {
        const [row] = find(where)

        if (!row) throw createError(NOT_FOUND, 'Record not found')

        deleteRows(name, [row])

        return row
      }),
    ),
    deleteMany: vi.fn(({ where }: Args) =>
      settle(() => {
        const matchingRows = find(where)

        deleteRows(name, matchingRows)

        return { count: matchingRows.length }
      }),
    ),
    fields: Object.fromEntries(
      (config.fields ?? []).map((field) => [field, { fieldReference: field }]),
    ),
  }
}
