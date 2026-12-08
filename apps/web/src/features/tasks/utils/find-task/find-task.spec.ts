import { describe, expect, test } from 'vitest'
import { CONTACT_TASK, FOOTER_TASK } from '../../testing'
import { findTask } from './find-task'

const TASKS = [FOOTER_TASK, CONTACT_TASK]

describe('findTask', () => {
  test('finds a task by its number', () => {
    expect(findTask(TASKS, '2')).toBe(CONTACT_TASK)
  })

  test.each(['3', '0', '01', '1.5', 'x', '', '-1', ' 1'])(
    'finds nothing for «%s»',
    (number) => {
      expect(findTask(TASKS, number)).toBeUndefined()
    },
  )
})
