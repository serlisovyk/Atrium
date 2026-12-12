import { describe, expect, test } from 'vitest'
import { findProjectSettingsSection } from './find-project-settings-section'

describe('findProjectSettingsSection', () => {
  test.each(['owner', 'admin'] as const)(
    'opens general for %s without an id',
    (role) => {
      expect(findProjectSettingsSection(role, undefined)?.id).toBe('general')
    },
  )

  test('opens labels for a member without an id', () => {
    expect(findProjectSettingsSection('member', undefined)?.id).toBe('labels')
  })

  test('finds a section by its id', () => {
    expect(findProjectSettingsSection('admin', 'danger')?.id).toBe('danger')
  })

  test.each(['statuses', 'general', 'nope'])(
    'finds nothing for a member and %s',
    (sectionId) => {
      expect(findProjectSettingsSection('member', sectionId)).toBeUndefined()
    },
  )

  test('matches the id exactly', () => {
    expect(findProjectSettingsSection('owner', 'Statuses')).toBeUndefined()
  })
})
