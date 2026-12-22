import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { HEADER_FIT_STEPS } from '../../constants'

const frameCss = readFileSync(
  join(import.meta.dirname, 'header-frame.module.css'),
  'utf8',
)

const LOGO_RULE = /\.logo \{\n([\s\S]*?)\n\}/

describe('HeaderFrame styles', () => {
  test('gives the logo only the room the buttons leave', () => {
    const logoRule = LOGO_RULE.exec(frameCss)?.[1] ?? ''

    expect(logoRule).toMatch(/flex: 1 1 0;/)
    expect(logoRule).toMatch(/min-width: 0;/)
  })

  test('wraps the buttons to a second row rather than let them leave the screen', () => {
    expect(frameCss).toMatch(/flex-wrap: wrap;/)
  })

  test('says from the desktop width what every step of the fit takes away', () => {
    const desktopRules = frameCss.slice(frameCss.indexOf('@media (width >= 48rem)'))

    for (const step of HEADER_FIT_STEPS) {
      expect(desktopRules).toContain(`&[data-fit~='${step}']`)
    }
  })
})
