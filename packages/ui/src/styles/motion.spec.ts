import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const tokensCss = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8')
const resetCss = readFileSync(join(import.meta.dirname, 'reset.css'), 'utf8')

const COMPONENTS_DIR = join(import.meta.dirname, '..', 'components')

const readModule = (name: string) =>
  readFileSync(join(COMPONENTS_DIR, name, `${name}.module.css`), 'utf8')

const readTransitions = (css: string) =>
  [...css.matchAll(/transition: *([^;]+);/g)].map((match) => match[1] ?? '')

const TRANSITIONED = [
  ['button', ['color', 'background-color', 'border-color', 'box-shadow']],
  ['menu', ['color', 'background-color']],
  ['text-field', ['border-color', 'background-color']],
  ['select-field', ['border-color', 'background-color']],
] as const

describe('motion tokens', () => {
  test('define the state and base durations and the easing', () => {
    expect(tokensCss).toMatch(/--duration-state: *140ms;/)
    expect(tokensCss).toMatch(/--duration-base: *200ms;/)
    expect(tokensCss).toMatch(/--ease-standard: *[^;]+;/)
  })

  test('are zero under reduced motion', () => {
    const reduced = /@media [(]prefers-reduced-motion: *reduce[)] *{([^}]*)}/.exec(
      tokensCss,
    )?.[1]

    expect(reduced).toMatch(/--duration-state: *0ms;/)
    expect(reduced).toMatch(/--duration-base: *0ms;/)
  })
})

describe('transitions', () => {
  test.each(TRANSITIONED)(
    '%s names its properties and uses the tokens',
    (name, properties) => {
      const transitions = readTransitions(readModule(name))
      const declared = transitions.join(' ')

      expect(transitions.length).toBeGreaterThan(0)

      for (const property of properties) {
        expect(declared).toMatch(new RegExp(`${property} var[(]--duration-state[)]`))
      }
    },
  )

  test('the text link fades its colour', () => {
    expect(readTransitions(resetCss).join(' ')).toMatch(
      /color var[(]--duration-state[)] var[(]--ease-standard[)]/,
    )
  })

  test('the theme cross-fade runs for the base duration', () => {
    expect(resetCss).toMatch(
      /::view-transition-group[(]root[)] *{[^}]*animation-duration: *var[(]--duration-base[)]/,
    )
  })

  test('no module transitions everything or sets its own duration or easing', () => {
    const files = readdirSync(COMPONENTS_DIR)
      .filter((name) => existsSync(join(COMPONENTS_DIR, name, `${name}.module.css`)))
      .map(readModule)
    const transitions = [...files, resetCss].flatMap(readTransitions)

    for (const declaration of transitions) {
      const transition = declaration.replace(/var[(][^)]*[)]/g, '')

      expect(transition).not.toMatch(/\ball\b/)
      expect(transition).not.toMatch(/\d(ms|s)\b/)
      expect(transition).not.toMatch(/\b(ease|linear|ease-in|ease-out)\b/)
    }
  })
})
