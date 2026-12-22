import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const logoCss = readFileSync(join(import.meta.dirname, 'logo.module.css'), 'utf8')

describe('Logo styles', () => {
  test('drops the word and then the mark into a clipped line when a narrow screen has no room', () => {
    const narrow = logoCss.slice(logoCss.indexOf('@media (width < 48rem)'))

    expect(narrow).toMatch(/flex-wrap: wrap;/)
    expect(narrow).toMatch(/height: var\(--brand-mark-size\);/)
    expect(narrow).toMatch(/overflow: hidden;/)
    expect(narrow).toMatch(/&::before \{/)
  })
})
