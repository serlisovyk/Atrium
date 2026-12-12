import { isNotFound } from '@tanstack/react-router'
import { describe, expect, test } from 'vitest'
import { WORKSPACE } from '@features/workspaces/testing'
import { requireProjectSettingsSection } from './require-project-settings-section'

function catchThrown(callback: () => unknown) {
  try {
    callback()
  } catch (error) {
    return error
  }
}

describe('requireProjectSettingsSection', () => {
  test('returns the section the role may see', () => {
    expect(requireProjectSettingsSection(WORKSPACE, 'access').id).toBe('access')
  })

  test('returns the first section without an id', () => {
    expect(requireProjectSettingsSection(WORKSPACE, undefined).id).toBe('general')
  })

  test('throws not-found for an unknown section', () => {
    expect(
      isNotFound(catchThrown(() => requireProjectSettingsSection(WORKSPACE, 'x'))),
    ).toBe(true)
  })

  test('throws not-found for a section the role may not see', () => {
    const error = catchThrown(() =>
      requireProjectSettingsSection({ ...WORKSPACE, role: 'member' }, 'danger'),
    )

    expect(isNotFound(error)).toBe(true)
  })

  test('throws not-found without a workspace', () => {
    expect(
      isNotFound(
        catchThrown(() => requireProjectSettingsSection(undefined, undefined)),
      ),
    ).toBe(true)
  })
})
