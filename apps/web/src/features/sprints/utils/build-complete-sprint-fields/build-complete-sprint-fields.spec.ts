import { describe, expect, test } from 'vitest'
import { FIRST_SPRINT, SECOND_SPRINT } from '../../testing'
import { buildCompleteSprintFields } from './build-complete-sprint-fields'

describe('buildCompleteSprintFields', () => {
  test('is one select named moveTo', () => {
    const [field, ...rest] = buildCompleteSprintFields([FIRST_SPRINT])

    expect(rest).toEqual([])
    expect(field).toMatchObject({
      name: 'moveTo',
      type: 'select',
      label: 'sprints.fields.moveTo',
    })
  })

  test('offers the backlog first and then the sprints by number', () => {
    const [field] = buildCompleteSprintFields([SECOND_SPRINT, FIRST_SPRINT])

    expect(field?.options).toEqual([
      { value: '', label: 'sprints.options.backlog' },
      { value: FIRST_SPRINT.id, text: 'Sprint 1' },
      { value: SECOND_SPRINT.id, text: 'Sprint 2' },
    ])
  })

  test('offers only the backlog when no sprint is planned', () => {
    const [field] = buildCompleteSprintFields([])

    expect(field?.options).toEqual([{ value: '', label: 'sprints.options.backlog' }])
  })
})
