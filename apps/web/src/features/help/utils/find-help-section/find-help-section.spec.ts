import { describe, expect, test } from 'vitest'
import { findHelpSection } from './find-help-section'

describe('findHelpSection', () => {
  test('finds a section of the table of contents', () => {
    expect(findHelpSection('start')?.id).toBe('start')
  })

  test('returns nothing for an unknown id', () => {
    expect(findHelpSection('nope')).toBeUndefined()
  })
})
