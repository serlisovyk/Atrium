import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const WIDE_BLOCK = /@media \(width >= 48rem\) \{[^{}]*\}/g

function readStyles(folder: string, file: string) {
  return readFileSync(join(import.meta.dirname, '..', folder, file), 'utf8')
}

function withoutWideBlocks(css: string) {
  return css.replace(WIDE_BLOCK, '')
}

describe('Board styles', () => {
  test('scroll inside a column only from 48rem, a phone page scrolls as a whole', () => {
    const files = [
      readStyles('board-strip', 'board-strip.module.css'),
      readStyles('board-column-frame', 'board-column-frame.module.css'),
    ]

    for (const css of files) {
      expect(css).toMatch(/@media \(width >= 48rem\) \{[^{}]*overflow-y/)
      expect(withoutWideBlocks(css)).not.toContain('overflow-y')
    }
  })
})
