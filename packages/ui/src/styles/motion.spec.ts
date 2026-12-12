import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const tokensCss = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8')
const resetCss = readFileSync(join(import.meta.dirname, 'reset.css'), 'utf8')
const rowMotionCss = readFileSync(
  join(import.meta.dirname, 'row-motion.css'),
  'utf8',
)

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
    expect(tokensCss).toMatch(/--scale-enter: *0[.]96;/)
  })

  test('are zero under reduced motion', () => {
    const reduced = /@media [(]prefers-reduced-motion: *reduce[)] *{([^}]*)}/.exec(
      tokensCss,
    )?.[1]

    expect(reduced).toMatch(/--duration-state: *0ms;/)
    expect(reduced).toMatch(/--duration-base: *0ms;/)
    expect(reduced).toMatch(/--duration-stagger: *0ms;/)
    expect(reduced).toMatch(/--duration-highlight: *0ms;/)
  })

  test('define the stagger step and the highlight duration', () => {
    expect(tokensCss).toMatch(/--duration-stagger: *40ms;/)
    expect(tokensCss).toMatch(/--duration-highlight: *1600ms;/)
  })
})

describe('row motion', () => {
  test('a row of the first load slides in through the tokens', () => {
    expect(rowMotionCss).toMatch(
      /\[data-row-motion='enter'\] *{[^}]*animation: *row-enter var[(]--duration-base[)] var[(]--ease-standard[)] backwards/,
    )
  })

  test('the stagger covers the first eight rows and the rest take the delay of the eighth', () => {
    for (const row of [2, 3, 4, 5, 6, 7]) {
      expect(rowMotionCss).toContain(`&:nth-child(${row})`)
    }

    expect(rowMotionCss).toMatch(
      /&:nth-child[(]n [+] 8[)] *{[^}]*animation-delay: *calc[(]7 \* var[(]--duration-stagger[)][)]/,
    )
  })

  test('a row keeps its animation when its position changes', () => {
    expect(rowMotionCss).not.toMatch(/animation: *none/)
    expect(rowMotionCss).toMatch(
      /&:nth-child[(]2[)] *{[^}]*var[(]--duration-stagger[)]/,
    )
  })

  test('a new row fades its tint out for the highlight duration', () => {
    expect(rowMotionCss).toMatch(
      /\[data-row-motion='new'\] *{[^}]*animation: *row-highlight var[(]--duration-highlight[)]/,
    )
    expect(rowMotionCss).toContain('var(--color-accent-soft)')
  })

  test('adds no reduced-motion block of its own', () => {
    expect(rowMotionCss).not.toContain('prefers-reduced-motion')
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

  describe('the page transition', () => {
    const pageBlock =
      /:root:active-view-transition-type[(]page[)] *{([\s\S]*)}\s*$/.exec(
        resetCss,
      )?.[1]

    test('leaves the root still and the content group unmoved', () => {
      expect(pageBlock).toMatch(
        /&::view-transition-old[(]root[)] *{[^}]*display: none/,
      )
      expect(pageBlock).toMatch(
        /&::view-transition-new[(]root[)] *{[^}]*animation: none/,
      )
      expect(pageBlock).toMatch(
        /&::view-transition-group[(]page-content[)] *{[^}]*animation-name: none/,
      )
    })

    test('keeps the fill mode of the content group, or the old image comes back for a frame at the end', () => {
      const group = /&::view-transition-group[(]page-content[)] *{([^}]*)}/.exec(
        pageBlock ?? '',
      )?.[1]

      expect(group).toBeDefined()
      expect(group).not.toMatch(/animation:/)
    })

    test('fades the content for the base duration', () => {
      expect(pageBlock).toMatch(
        /&::view-transition-old[(]page-content[)],\s*&::view-transition-new[(]page-content[)] *{[^}]*animation-duration: *var[(]--duration-base[)];[^}]*animation-timing-function: *var[(]--ease-standard[)]/,
      )
    })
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

describe('skeleton pulse', () => {
  const skeletonCss = readModule('skeleton')

  test('runs for the pulse token and stops under reduced motion', () => {
    expect(tokensCss).toMatch(/--duration-pulse: *[\d.]+m?s;/)
    expect(skeletonCss).toMatch(
      /animation: *pulse var[(]--duration-pulse[)] var[(]--ease-standard[)] infinite/,
    )
    expect(skeletonCss).toMatch(
      /@media [(]prefers-reduced-motion: *reduce[)] *{[^}]*animation: none/,
    )
  })
})

const ENTER_SCALE = 'var(--scale-enter)'

const SIDES = [
  ['top', 'bottom'],
  ['bottom', 'top'],
  ['left', 'right'],
  ['right', 'left'],
] as const

const readBaseDeclarations = (css: string, selector: string) => {
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start + selector.length + 2)
  const nested = body.search(/\n {2}[&@]/)

  return nested === -1 ? body : body.slice(0, nested)
}

describe('overlay motion', () => {
  const dialogCss = readModule('dialog')
  const menuCss = readModule('menu')
  const tooltipCss = readModule('tooltip')
  const toastCss = readModule('toast')

  test.each([
    ['dialog', dialogCss, 'base'],
    ['menu', menuCss, 'state'],
    ['tooltip', tooltipCss, 'state'],
  ] as const)(
    '%s fades and scales through the tokens and keeps itself displayed while it leaves',
    (_name, css, duration) => {
      const declared = readTransitions(css).join(' ')

      for (const property of ['opacity', 'scale']) {
        expect(declared).toMatch(
          new RegExp(
            `${property} var[(]--duration-${duration}[)] var[(]--ease-standard[)]`,
          ),
        )
      }

      for (const property of ['display', 'overlay']) {
        expect(declared).toMatch(
          new RegExp(`${property} var[(]--duration-${duration}[)] allow-discrete`),
        )
      }

      expect(css).toContain('@starting-style')
      expect(css).toContain(`scale: ${ENTER_SCALE}`)
    },
  )

  test('the dialog backdrop fades with the dialog', () => {
    expect(dialogCss).toMatch(/&::backdrop {[^}]*transition:[^;]*opacity/)
    expect(dialogCss).toMatch(/::backdrop {[^}]*opacity: 1/)
  })

  test('a closed dialog is not displayed once its exit has ended', () => {
    expect(readBaseDeclarations(dialogCss, '.dialog')).not.toMatch(/\bdisplay:/)
    expect(dialogCss).toMatch(/&\[open\] {[^}]*display: grid/)
  })

  test.each([
    ['menu', menuCss],
    ['tooltip', tooltipCss],
  ] as const)('%s grows from the side that faces its trigger', (_name, css) => {
    for (const [placement, origin] of SIDES) {
      expect(css).toMatch(
        new RegExp(
          `\\[data-placement\\^='${placement}'\\] {[^}]*transform-origin: ${origin}`,
        ),
      )
    }
  })

  test('the toast slides in from the bottom through the tokens', () => {
    const declared = readTransitions(toastCss).join(' ')

    for (const property of ['opacity', 'translate']) {
      expect(declared).toMatch(
        new RegExp(`${property} var[(]--duration-base[)] var[(]--ease-standard[)]`),
      )
    }

    expect(toastCss).toMatch(/@starting-style {[^}]*translate: 0 var[(]--space-/)
  })

  test('the toast leaves the same way and is displayed until its exit ends', () => {
    expect(readTransitions(toastCss).join(' ')).toMatch(
      /display var[(]--duration-base[)] allow-discrete/,
    )
    expect(toastCss).toMatch(
      /&\[hidden\] {[^}]*display: none;[^}]*opacity: 0;[^}]*translate: 0 var[(]--space-/,
    )
    expect(readBaseDeclarations(toastCss, '.toast')).toMatch(/display: flex/)
  })

  test('no overlay module adds a reduced-motion block of its own', () => {
    for (const css of [dialogCss, menuCss, tooltipCss, toastCss]) {
      expect(css).not.toContain('prefers-reduced-motion')
    }
  })
})
