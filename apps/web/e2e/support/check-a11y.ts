import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

const COLOR_SCHEMES = ['light', 'dark'] as const
const BLOCKING_IMPACTS = new Set(['serious', 'critical'])
const NOT_PART_OF_THE_LABEL = [
  {
    reason: 'the key hint of the search button is announced by aria-keyshortcuts',
    rule: 'label-content-name-mismatch',
    element: 'button[aria-keyshortcuts="Control+K Meta+K"]',
  },
  {
    reason: 'the initials of the avatar picture the name, they are not a label',
    rule: 'label-content-name-mismatch',
    element: 'a[href="/account"]',
  },
]

async function isExempt(page: Page, rule: string, target: string) {
  const matches = await Promise.all(
    NOT_PART_OF_THE_LABEL.filter((exemption) => exemption.rule === rule).map(
      ({ element }) => page.locator(target).and(page.locator(element)).count(),
    ),
  )

  return matches.some((count) => count > 0)
}

async function waitForAnimations(page: Page) {
  await page.evaluate(async () => {
    const finite = document
      .getAnimations()
      .filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity)

    await Promise.allSettled(finite.map(({ finished }) => finished))
  })
}

async function findBlockingViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations
    .filter(({ impact }) => BLOCKING_IMPACTS.has(impact ?? ''))
    .flatMap(({ id, nodes }) =>
      nodes.map(({ target, html, any }) => ({
        rule: id,
        target: target.join(' '),
        html,
        details: any.map(({ message }) => message).join(' '),
      })),
    )
  const exempt = await Promise.all(
    found.map(({ rule, target }) => isExempt(page, rule, target)),
  )

  return found.filter((_, index) => !exempt[index])
}

export async function expectNoBlockingViolations(page: Page) {
  for (const colorScheme of COLOR_SCHEMES) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await waitForAnimations(page)

    expect
      .soft(await findBlockingViolations(page), `axe, ${colorScheme} scheme`)
      .toEqual([])
  }

  await page.emulateMedia({ colorScheme: null, reducedMotion: null })
}
