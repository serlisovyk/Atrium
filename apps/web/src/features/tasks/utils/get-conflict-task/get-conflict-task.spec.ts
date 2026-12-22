import { AxiosError, type AxiosResponse } from 'axios'
import { describe, expect, test } from 'vitest'
import { FOOTER_TASK } from '../../testing'
import { getConflictTask } from './get-conflict-task'

function errorWith(data: unknown) {
  const response: Partial<AxiosResponse> = { data }
  const error = new AxiosError('Conflict')

  return Object.assign(error, { response })
}

describe('getConflictTask', () => {
  test('reads the current task out of a conflict', () => {
    const task = {
      ...FOOTER_TASK,
      isSaved: false,
      isWatching: false,
      watcherCount: 0,
    }
    const error = errorWith({
      error: {
        code: 'TASK_EDIT_CONFLICT',
        message: 'Conflict',
        details: { task },
      },
    })

    expect(getConflictTask(error)).toMatchObject({ id: FOOTER_TASK.id })
  })

  test('answers nothing to another error', () => {
    const other = errorWith({ error: { code: 'NOT_FOUND', message: 'Missing' } })

    expect(getConflictTask(other)).toBeUndefined()
    expect(getConflictTask(new Error('Offline'))).toBeUndefined()
  })
})
