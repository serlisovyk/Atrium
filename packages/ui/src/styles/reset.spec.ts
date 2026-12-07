import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const resetCss = readFileSync(join(import.meta.dirname, 'reset.css'), 'utf8')

describe('reset', () => {
  test('reserves the scrollbar gutter on the scroll root', () => {
    expect(resetCss).toMatch(/html *{[^}]*scrollbar-gutter: *stable/)
  })
})
