import { afterEach, expect, test } from 'vitest'
import { hideFirstSteps } from '../hide-first-steps'
import { removeAllFirstSteps } from './remove-all-first-steps'

afterEach(() => localStorage.clear())

test('removeAllFirstSteps removes the flags of every user and keeps the other keys', () => {
  hideFirstSteps('user-1', 'workspace-1')
  hideFirstSteps('user-2', 'workspace-2')
  localStorage.setItem('atrium.theme', 'dark')

  removeAllFirstSteps()

  expect(Object.keys(localStorage)).toEqual(['atrium.theme'])
})
