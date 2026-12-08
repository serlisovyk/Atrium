import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const SRC_DIR = join(import.meta.dirname, '..')

const modules = readdirSync(SRC_DIR, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.module.css'))
  .map((path) => ({ path, css: readFileSync(join(SRC_DIR, path), 'utf8') }))

const readTransitions = (css: string) =>
  [...css.matchAll(/transition: *([^;]+);/g)].map((match) => match[1] ?? '')

describe('transitions of the app', () => {
  test('a sidebar link fades its colours', () => {
    const link = modules.find(({ path }) => path.endsWith('sidebar-link.module.css'))
    const declared = readTransitions(link?.css ?? '').join(' ')

    expect(declared).toMatch(/color var[(]--duration-state[)]/)
    expect(declared).toMatch(/background-color var[(]--duration-state[)]/)
  })

  test('the content column takes its view transition name only during a page transition', () => {
    const column = modules.find(({ path }) =>
      path.endsWith('content-column.module.css'),
    )

    expect(column?.css).toMatch(
      /:global[(]:root[)]:active-view-transition-type[(]page[)] *& *{[^}]*view-transition-name: *page-content;/,
    )
  })

  test('no module transitions everything or sets its own duration or easing', () => {
    const transitions = modules.flatMap(({ css }) => readTransitions(css))

    expect(transitions.length).toBeGreaterThan(0)

    for (const declaration of transitions) {
      const transition = declaration.replace(/var[(][^)]*[)]/g, '')

      expect(transition).not.toMatch(/\ball\b/)
      expect(transition).not.toMatch(/\d(ms|s)\b/)
      expect(transition).not.toMatch(/\b(ease|linear|ease-in|ease-out)\b/)
    }
  })

  test('no module keeps a duration token that was removed', () => {
    for (const { css } of modules) {
      expect(css).not.toContain('--duration-layout')
    }
  })
})
