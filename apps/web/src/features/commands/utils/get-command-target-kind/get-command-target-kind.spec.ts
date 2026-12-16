import { describe, expect, test } from 'vitest'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { getCommandTargetKind } from './get-command-target-kind'

describe('getCommandTargetKind', () => {
  test('keeps the kind a command has of its own', () => {
    expect(
      getCommandTargetKind({ id: 'goProject', targetKind: 'project' }, PROJECT),
    ).toBe('project')
    expect(getCommandTargetKind({ id: 'theme' }, PROJECT)).toBeUndefined()
  })

  test('creating a task needs no step inside an active project', () => {
    expect(getCommandTargetKind({ id: 'newTask' }, PROJECT)).toBeUndefined()
  })

  test('creating a task asks for an active project elsewhere and in an archived one', () => {
    expect(getCommandTargetKind({ id: 'newTask' }, undefined)).toBe('activeProject')
    expect(getCommandTargetKind({ id: 'newTask' }, ARCHIVED_PROJECT)).toBe(
      'activeProject',
    )
  })
})
