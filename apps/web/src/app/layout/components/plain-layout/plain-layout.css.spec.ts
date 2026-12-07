import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const layoutCss = readFileSync(
  join(import.meta.dirname, 'plain-layout.module.css'),
  'utf8',
)

describe('PlainLayout styles', () => {
  test('declares the column as a shrinkable track', () => {
    expect(layoutCss).toMatch(/ \/ minmax\(0, 1fr\);/)
  })
})
