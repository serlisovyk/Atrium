import { describe, expect, test } from 'vitest'
import { PROJECT_VIEW } from '@shared/constants'
import { resolveProjectView } from './resolve-project-view'

describe('resolveProjectView', () => {
  test('takes no view for the board', () => {
    expect(resolveProjectView(undefined, true)).toBe(PROJECT_VIEW.BOARD)
  })

  test('keeps the list and the backlog when the project has sprints', () => {
    expect(resolveProjectView(PROJECT_VIEW.LIST, true)).toBe(PROJECT_VIEW.LIST)
    expect(resolveProjectView(PROJECT_VIEW.BACKLOG, true)).toBe(PROJECT_VIEW.BACKLOG)
  })

  test('keeps the time view with and without sprints', () => {
    expect(resolveProjectView(PROJECT_VIEW.TIME, true)).toBe(PROJECT_VIEW.TIME)
    expect(resolveProjectView(PROJECT_VIEW.TIME, false)).toBe(PROJECT_VIEW.TIME)
  })

  test('takes the backlog for the board when the project has no sprints', () => {
    expect(resolveProjectView(PROJECT_VIEW.BACKLOG, false)).toBe(PROJECT_VIEW.BOARD)
  })
})
