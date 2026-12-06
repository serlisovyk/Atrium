import { afterEach, describe, expect, test } from 'vitest'
import { isMacPlatform } from './is-mac-platform'

function stubPlatform(platform: string, userAgentData?: { platform: string }) {
  Object.defineProperty(navigator, 'platform', {
    value: platform,
    configurable: true,
  })
  Object.defineProperty(navigator, 'userAgentData', {
    value: userAgentData,
    configurable: true,
  })
}

describe('isMacPlatform', () => {
  afterEach(() => stubPlatform('', undefined))

  test('is true for a Mac read from navigator.platform', () => {
    stubPlatform('MacIntel')

    expect(isMacPlatform()).toBe(true)
  })

  test('is false for Windows and Linux', () => {
    stubPlatform('Win32')

    expect(isMacPlatform()).toBe(false)
  })

  test('prefers the platform of userAgentData when there is one', () => {
    stubPlatform('Win32', { platform: 'macOS' })

    expect(isMacPlatform()).toBe(true)
  })
})
