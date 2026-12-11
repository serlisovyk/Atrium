import { describe, expect, test } from 'vitest'
import { isStaleBundleError } from './is-stale-bundle-error'

describe('isStaleBundleError', () => {
  test.each([
    'Failed to fetch dynamically imported module: https://atrium.app/assets/members-3fa9.js',
    'error loading dynamically imported module: https://atrium.app/assets/members-3fa9.js',
    'Importing a module script failed.',
    'Unable to preload CSS for /assets/members-3fa9.css',
  ])('recognises «%s»', (message) => {
    expect(isStaleBundleError(new TypeError(message))).toBe(true)
  })

  test.each([
    new Error('Network Error'),
    new TypeError("Cannot read properties of undefined (reading 'id')"),
    'Failed to fetch dynamically imported module',
    null,
    undefined,
  ])('does not take %s for a stale bundle', (error) => {
    expect(isStaleBundleError(error)).toBe(false)
  })
})
