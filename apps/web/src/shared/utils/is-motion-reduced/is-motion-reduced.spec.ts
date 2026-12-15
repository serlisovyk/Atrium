import { afterEach, describe, expect, test } from 'vitest'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { isMotionReduced } from './is-motion-reduced'

describe('isMotionReduced', () => {
  afterEach(() => document.documentElement.removeAttribute('data-motion'))

  test('is false when neither the system nor the settings ask for less motion', () => {
    stubMatchMedia(false)

    expect(isMotionReduced()).toBe(false)
  })

  test('is true when the system asks for less motion', () => {
    stubMatchMedia(true)

    expect(isMotionReduced()).toBe(true)
  })

  test('is true when the settings ask for less motion', () => {
    stubMatchMedia(false)
    document.documentElement.dataset.motion = 'reduce'

    expect(isMotionReduced()).toBe(true)
  })
})
