import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const sidebarCss = readFileSync(
  join(import.meta.dirname, 'sidebar-shell.module.css'),
  'utf8',
)

const LIST_RULE = /\.list\s*\{([^}]*)\}/

describe('SidebarShell styles', () => {
  test('holds the list in one shrinkable track, so a long project name ends with an ellipsis', () => {
    const listRule = LIST_RULE.exec(sidebarCss)?.[1] ?? ''

    expect(listRule).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\);/)
  })
})
