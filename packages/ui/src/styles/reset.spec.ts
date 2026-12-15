import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const resetCss = readFileSync(join(import.meta.dirname, 'reset.css'), 'utf8')

describe('reset', () => {
  test('reserves the scrollbar gutter on the scroll root', () => {
    expect(resetCss).toMatch(/html *{[^}]*scrollbar-gutter: *stable/)
  })
})

describe('text links', () => {
  const tokensCss = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8')

  test('take their decoration from a token that is none by default', () => {
    expect(tokensCss).toMatch(/--link-decoration: *none;/)
    expect(resetCss).toMatch(
      /\na *{[^}]*text-decoration: *var[(]--link-decoration[)]/,
    )
  })

  test('data-links makes the token underline and nothing else', () => {
    const block = /:root\[data-links='underline'\] *{([^}]*)}/.exec(tokensCss)?.[1]

    expect(block?.trim()).toBe('--link-decoration: underline;')
  })

  test('still underline on hover and focus', () => {
    expect(resetCss).toMatch(
      /a:where[(]:hover, :focus-visible[)] *{[^}]*text-decoration: *underline/,
    )
  })
})
