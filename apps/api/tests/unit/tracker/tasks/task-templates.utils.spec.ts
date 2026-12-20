import { describe, expect, test } from 'vitest'
import type { CreateTaskFromTemplateRequest } from '@atrium/shared'
import type { TaskTemplateRow } from '@modules/tracker/tasks/templates/task-templates.types'
import {
  isTitleTooLong,
  toTaskLabelIds,
  toTaskRequest,
  toTaskTemplate,
  toTemplateTitle,
} from '@modules/tracker/tasks/templates/task-templates.utils'
import { UNKNOWN_ID } from '@tests/support/constants'

const FIRST_ID = UNKNOWN_ID

const SECOND_ID = '0195d6c0-0000-7000-8000-000000000002'

const ROW: TaskTemplateRow = {
  id: '0195d6c0-0000-7000-8000-000000000009',
  name: 'Bug',
  titlePrefix: 'Bug:',
  description: 'Steps',
  priority: 'high',
  estimateMinutes: 60,
  points: 3,
  labels: [{ labelId: SECOND_ID }, { labelId: FIRST_ID }],
}

const REQUEST: CreateTaskFromTemplateRequest = { title: 'Login fails' }

describe('toTaskTemplate', () => {
  test('lists the labels by id', () => {
    expect(toTaskTemplate(ROW).labelIds).toEqual([FIRST_ID, SECOND_ID])
  })

  test('drops the label rows', () => {
    expect(toTaskTemplate(ROW)).not.toHaveProperty('labels')
  })
})

describe('toTemplateTitle', () => {
  test('puts the prefix and a space before the title', () => {
    expect(toTemplateTitle('Bug:', 'Login fails')).toBe('Bug: Login fails')
  })

  test('keeps the title when the prefix is empty', () => {
    expect(toTemplateTitle('', 'Login fails')).toBe('Login fails')
  })
})

describe('isTitleTooLong', () => {
  test.each([
    [200, false],
    [201, true],
  ])('a title of %i characters: %s', (length, expected) => {
    expect(isTitleTooLong('t'.repeat(length))).toBe(expected)
  })
})

describe('toTaskRequest', () => {
  test('takes the template fields the request does not send', () => {
    expect(toTaskRequest(ROW, REQUEST)).toEqual({
      title: 'Bug: Login fails',
      description: 'Steps',
      priority: 'high',
      estimateMinutes: 60,
      points: 3,
      assigneeId: null,
      dueDate: null,
      sprintId: null,
      parentId: null,
      statusId: undefined,
    })
  })

  test('lets every sent field win, a null included', () => {
    const request = {
      ...REQUEST,
      description: '',
      priority: 'low',
      estimateMinutes: null,
      points: null,
    } as const

    expect(toTaskRequest(ROW, request)).toMatchObject({
      description: '',
      priority: 'low',
      estimateMinutes: null,
      points: null,
    })
  })

  test('passes the fields only a request has', () => {
    const request = {
      ...REQUEST,
      assigneeId: FIRST_ID,
      dueDate: '2026-12-31',
      sprintId: SECOND_ID,
      parentId: FIRST_ID,
      statusId: SECOND_ID,
    }

    expect(toTaskRequest(ROW, request)).toMatchObject({
      assigneeId: FIRST_ID,
      dueDate: '2026-12-31',
      sprintId: SECOND_ID,
      parentId: FIRST_ID,
      statusId: SECOND_ID,
    })
  })
})

describe('toTaskLabelIds', () => {
  test('takes the labels of the template when the request has none', () => {
    expect(toTaskLabelIds(ROW, REQUEST).toSorted()).toEqual([FIRST_ID, SECOND_ID])
  })

  test('takes the labels of the request, an empty list included, once each', () => {
    expect(toTaskLabelIds(ROW, { ...REQUEST, labelIds: [] })).toEqual([])
    expect(
      toTaskLabelIds(ROW, { ...REQUEST, labelIds: [FIRST_ID, FIRST_ID] }),
    ).toEqual([FIRST_ID])
  })
})
