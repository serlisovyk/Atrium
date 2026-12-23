import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const menuCss = readFileSync(join(import.meta.dirname, 'menu.module.css'), 'utf8')

const MENU_RULE = /\.menu \{\n([\s\S]*?)^ {2}&\[/m

describe('Menu styles', () => {
  test('scrolls a menu that is taller than the screen, so every item stays reachable', () => {
    const menuRule = MENU_RULE.exec(menuCss)?.[1] ?? ''

    expect(menuRule).toMatch(
      /max-height: min\(\s*100dvh - var\(--header-height\),\s*var\(--popover-available-height,/,
    )
    expect(menuRule).toMatch(/overflow-y: auto;/)
  })
})
