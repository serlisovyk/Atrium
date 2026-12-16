import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'search-row.module.css'), 'utf8')

test('the hotkey hint is hidden below the width where the keys work', () => {
  const rule = /^\.hotkey \{([^}]*?)(?:\n\s*@media[^{]*\{[^}]*\}\s*)?\}/m.exec(css)

  expect(rule?.[1]).toMatch(/display: none/)
  expect(css).toMatch(
    /\.hotkey \{[\s\S]*?@media \(width >= 48rem\) \{\s*display: inline-flex/,
  )
})
