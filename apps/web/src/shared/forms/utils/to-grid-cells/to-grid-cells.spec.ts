import { describe, expect, test } from 'vitest'
import { toGridCells } from './to-grid-cells'

describe('toGridCells', () => {
  test('lists a row:column id for every pair, row by row', () => {
    const rows = [{ value: 'tasks' }, { value: 'projects' }]
    const columns = [{ value: 'read' }, { value: 'write' }]

    expect(toGridCells(rows, columns)).toEqual([
      'tasks:read',
      'tasks:write',
      'projects:read',
      'projects:write',
    ])
  })

  test('is empty without rows or without columns', () => {
    expect(toGridCells([], [{ value: 'read' }])).toEqual([])
    expect(toGridCells([{ value: 'tasks' }], [])).toEqual([])
  })
})
