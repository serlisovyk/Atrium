import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const readListRule = (component: string) => {
  const css = readFileSync(
    join(import.meta.dirname, `../components/${component}/${component}.module.css`),
    'utf8',
  )
  const rule = /^\.list \{\n([\s\S]*?)^\}/m.exec(css)?.[1]

  if (!rule) {
    throw new Error(`${component} has no .list rule`)
  }

  const openStart = rule.indexOf('&:popover-open {')

  return {
    closed: rule.slice(0, openStart),
    open: rule.slice(openStart),
  }
}

describe('popover list display', () => {
  test.each(['combobox-field', 'multi-select-field'])(
    'the closed list of %s declares no display, so the browser hides it',
    (component) => {
      expect(readListRule(component).closed).not.toMatch(/^ {2}display:/m)
    },
  )

  test('the open list of the combobox declares its display', () => {
    expect(readListRule('combobox-field').open).toMatch(/^ {4}display: grid;/m)
  })
})
