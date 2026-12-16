import { expect, test } from 'vitest'
import { getFirstStepsKey } from './get-first-steps-key'

test('getFirstStepsKey names the key after the user and the workspace', () => {
  expect(getFirstStepsKey('user-1', 'workspace-1')).toBe(
    'atrium.onboarding.user-1.workspace-1',
  )
})
