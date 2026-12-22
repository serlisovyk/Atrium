import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const layoutCss = readFileSync(
  join(import.meta.dirname, 'base-layout.module.css'),
  'utf8',
)

const COLUMNS = /grid-template-columns:([^;]+);/g

const ROWS = /grid-template-rows:([^;]+);/g

describe('BaseLayout styles', () => {
  test('ends every column list with a shrinkable track, so the sidebar animation adds no scrollbar', () => {
    const lists = [...layoutCss.matchAll(COLUMNS)].map((match) =>
      (match[1] ?? '').trim(),
    )

    expect(lists).toHaveLength(3)

    for (const list of lists) {
      expect(list).toMatch(/minmax\(0, 1fr\)$/)
    }
  })

  test('lets the header row grow when its buttons take a second row', () => {
    const rows = [...layoutCss.matchAll(ROWS)].map((match) =>
      (match[1] ?? '').trim(),
    )

    expect(rows).toEqual(['minmax(var(--header-height), auto) 1fr'])
  })
})
