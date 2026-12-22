import { describe, expect, test } from 'vitest'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
} from '@features/projects/testing'
import { toProjectTargets } from './to-project-targets'

const PROJECTS = [ARCHIVED_PROJECT, PROJECT, SECOND_PROJECT]

describe('toProjectTargets', () => {
  test('lists the active projects first and keeps the order inside each part', () => {
    expect(toProjectTargets(PROJECTS, false).map(({ id }) => id)).toEqual([
      'WEB',
      'MOB',
      'OLD',
    ])
  })

  test('names a project by its key and name and marks an archived one', () => {
    expect(toProjectTargets([ARCHIVED_PROJECT], false)).toEqual([
      {
        id: 'OLD',
        kind: 'project',
        code: 'OLD',
        name: 'Old site',
        iconUrl: null,
        isArchived: true,
      },
    ])
  })

  test('drops the archived projects when only the active ones are wanted', () => {
    expect(toProjectTargets(PROJECTS, true).map(({ id }) => id)).toEqual([
      'WEB',
      'MOB',
    ])
  })
})
