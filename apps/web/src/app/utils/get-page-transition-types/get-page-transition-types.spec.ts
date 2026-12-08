import { describe, expect, test } from 'vitest'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { getPageTransitionTypes } from './get-page-transition-types'

const FROM = { pathname: '/workspaces/ada-lab' }

describe('getPageTransitionTypes', () => {
  test('names the page transition when the path changes', () => {
    expect(
      getPageTransitionTypes({ fromLocation: FROM, pathChanged: true }),
    ).toEqual(['page'])
  })

  test('runs no transition when only the search changes', () => {
    expect(getPageTransitionTypes({ fromLocation: FROM, pathChanged: false })).toBe(
      false,
    )
  })

  test('runs no transition on the first load', () => {
    expect(getPageTransitionTypes({ pathChanged: true })).toBe(false)
  })

  test('runs no transition under reduced motion', () => {
    stubMatchMedia(true)

    expect(getPageTransitionTypes({ fromLocation: FROM, pathChanged: true })).toBe(
      false,
    )
  })
})
