import { describe, expect, test } from 'vitest'
import type { CommandTarget } from '@features/commands'
import type { StepViewInput } from '../../types'
import { getStepView } from './get-step-view'

const WEB: CommandTarget = {
  id: 'WEB',
  kind: 'project',
  code: 'WEB',
  name: 'Website',
  isArchived: false,
  iconUrl: null,
}

const MOB: CommandTarget = {
  id: 'MOB',
  kind: 'project',
  code: 'MOB',
  name: 'Mobile app',
  isArchived: false,
  iconUrl: null,
}

const INPUT: StepViewInput = { targets: [WEB, MOB], term: '', isPending: false }

describe('getStepView', () => {
  test('lists every target for an empty text', () => {
    const view = getStepView(INPUT)

    expect(view.state).toBe('list')
    expect(view.groups.map(({ id }) => id)).toEqual(['targets'])
    expect(view.groups[0]?.labelKey).toBe('search.groups.projects')
    expect(view.groups[0]?.items.map(({ id }) => id)).toEqual([
      'target-WEB',
      'target-MOB',
    ])
  })

  test('filters the targets by the name or the code, ignoring the case', () => {
    expect(getStepView({ ...INPUT, term: 'mob' }).groups[0]?.items).toHaveLength(1)
    expect(getStepView({ ...INPUT, term: 'SITE' }).groups[0]?.items).toHaveLength(1)
    expect(getStepView({ ...INPUT, term: 'e' }).groups[0]?.items).toHaveLength(2)
  })

  test('names the group of workspaces', () => {
    const workspace: CommandTarget = {
      id: 'ada-lab',
      kind: 'workspace',
      name: 'Ada Lab',
      isArchived: false,
      iconUrl: null,
    }

    expect(getStepView({ ...INPUT, targets: [workspace] }).groups[0]?.labelKey).toBe(
      'search.groups.workspaces',
    )
  })

  test('is loading while the targets load', () => {
    expect(getStepView({ ...INPUT, targets: [], isPending: true }).state).toBe(
      'loading',
    )
  })

  test('says there is nothing to pick when there are no targets', () => {
    expect(getStepView({ ...INPUT, targets: [] })).toEqual({
      state: 'none',
      groups: [],
    })
  })

  test('says nothing matches when the text filters every target out', () => {
    expect(getStepView({ ...INPUT, term: 'zzz' })).toEqual({
      state: 'empty',
      groups: [],
    })
  })
})
