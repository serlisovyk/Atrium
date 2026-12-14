import { describe, expect, test } from 'vitest'
import { isTaskDialogChange } from './is-task-dialog-change'

const BOARD = { pathname: '/workspaces/ada-lab/projects/WEB' }

const TASK = { pathname: '/workspaces/ada-lab/projects/WEB/tasks/12' }

describe('isTaskDialogChange', () => {
  test.each([
    ['opens', BOARD, TASK],
    ['closes', TASK, BOARD],
  ])('is true when a task dialog %s', (_name, fromLocation, toLocation) => {
    expect(isTaskDialogChange({ fromLocation, toLocation, pathChanged: true })).toBe(
      true,
    )
  })

  test('is false between two other pages', () => {
    expect(
      isTaskDialogChange({
        fromLocation: BOARD,
        toLocation: { pathname: '/workspaces/ada-lab/members' },
        pathChanged: true,
      }),
    ).toBe(false)
  })

  test('is false without locations', () => {
    expect(isTaskDialogChange({ pathChanged: true })).toBe(false)
  })
})
