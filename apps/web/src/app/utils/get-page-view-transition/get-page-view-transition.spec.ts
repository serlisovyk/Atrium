import { afterEach, describe, expect, test, vi } from 'vitest'
import { VIEW_TRANSITION_TYPES_SELECTOR } from '../../constants'
import { getPageTransitionTypes } from '../get-page-transition-types'
import { getPageViewTransition } from './get-page-view-transition'

describe('getPageViewTransition', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('runs the page transition where transition types are supported', () => {
    const supports = vi.fn(() => true)

    vi.stubGlobal('CSS', { supports })

    expect(getPageViewTransition()).toEqual({ types: getPageTransitionTypes })
    expect(supports).toHaveBeenCalledWith(VIEW_TRANSITION_TYPES_SELECTOR)
  })

  test('is off where transition types are not supported', () => {
    vi.stubGlobal('CSS', { supports: () => false })

    expect(getPageViewTransition()).toBe(false)
  })

  test('is off where there is no CSS.supports', () => {
    vi.stubGlobal('CSS', undefined)

    expect(getPageViewTransition()).toBe(false)
  })
})
