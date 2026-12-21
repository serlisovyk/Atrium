import { vi } from 'vitest'
import type { Row } from './engine/types'
import { db } from './store'

function snapshotRows() {
  const tables: Row[][] = Object.values(db)

  return tables.map((rows) => ({
    rows,
    items: rows.map((row) => ({ row, copy: { ...row } })),
  }))
}

function restoreRows(snapshot: ReturnType<typeof snapshotRows>) {
  for (const { rows, items } of snapshot) {
    for (const { row, copy } of items) {
      for (const key of Object.keys(row)) Reflect.deleteProperty(row, key)

      Object.assign(row, copy)
    }

    rows.splice(0, rows.length, ...items.map(({ row }) => row))
  }
}

export const runTransaction = vi.fn(async (run: () => Promise<unknown>) => {
  const snapshot = snapshotRows()

  try {
    return await run()
  } catch (error) {
    restoreRows(snapshot)

    throw error
  }
})
