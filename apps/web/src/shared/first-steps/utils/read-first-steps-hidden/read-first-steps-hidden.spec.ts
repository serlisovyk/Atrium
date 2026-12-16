import { afterEach, describe, expect, test } from 'vitest'
import { getFirstStepsKey } from '../get-first-steps-key'
import { hideFirstSteps } from '../hide-first-steps'
import { readFirstStepsHidden } from './read-first-steps-hidden'

const USER_ID = 'user-1'

const WORKSPACE_ID = 'workspace-1'

describe('readFirstStepsHidden', () => {
  afterEach(() => localStorage.clear())

  test('is false when nothing is stored', () => {
    expect(readFirstStepsHidden(USER_ID, WORKSPACE_ID)).toBe(false)
  })

  test('is true after the card was hidden', () => {
    hideFirstSteps(USER_ID, WORKSPACE_ID)

    expect(readFirstStepsHidden(USER_ID, WORKSPACE_ID)).toBe(true)
  })

  test('is false for another user and for another workspace', () => {
    hideFirstSteps(USER_ID, WORKSPACE_ID)

    expect(readFirstStepsHidden('user-2', WORKSPACE_ID)).toBe(false)
    expect(readFirstStepsHidden(USER_ID, 'workspace-2')).toBe(false)
  })

  test('is false for a value that is not the flag', () => {
    localStorage.setItem(getFirstStepsKey(USER_ID, WORKSPACE_ID), 'yes')

    expect(readFirstStepsHidden(USER_ID, WORKSPACE_ID)).toBe(false)
  })
})
