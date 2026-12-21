import { CASCADE } from '../cascade'
import { rowsOf, type ModelName } from '../schema'
import { createForeignKeyError } from './errors'
import type { Cascade, Row } from './types'

interface Link {
  rule: Cascade
  row: Row
}

function referencing(rule: Cascade, parent: Row) {
  return rowsOf(rule.child).filter((row) => row[rule.foreignKey] === parent.id)
}

export function deleteRows(model: ModelName, targets: Row[]) {
  const doomed = new Map<Row, ModelName>()
  const cleared: Link[] = []
  const blocking: Link[] = []

  function visit(parent: ModelName, row: Row) {
    if (doomed.has(row)) return

    doomed.set(row, parent)

    for (const rule of CASCADE.filter((item) => item.parent === parent)) {
      for (const child of referencing(rule, row)) {
        if (rule.onDelete === 'Cascade') {
          visit(rule.child, child)
          continue
        }

        const link = { rule, row: child }

        if (rule.onDelete === 'SetNull') cleared.push(link)

        if (rule.onDelete !== 'SetNull') blocking.push(link)
      }
    }
  }

  for (const row of targets) visit(model, row)

  const blocked = blocking.find(({ row }) => !doomed.has(row))

  if (blocked) {
    throw createForeignKeyError(blocked.rule.child, blocked.rule.foreignKey)
  }

  for (const name of new Set(doomed.values())) {
    const rows = rowsOf(name)

    rows.splice(0, rows.length, ...rows.filter((row) => !doomed.has(row)))
  }

  for (const { rule, row } of cleared) {
    if (!doomed.has(row)) row[rule.foreignKey] = null
  }
}
