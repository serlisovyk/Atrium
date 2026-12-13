import { describe, expect, test } from 'vitest'
import { IN_PROGRESS_STATUS } from '@features/tasks/testing'
import { MY_TASKS, UNSTARTED_MY_TASK } from '../../testing'
import { placeMyTask } from './place-my-task'

describe('placeMyTask', () => {
  test('gives the task the status, in both of its places', () => {
    const placed = placeMyTask(
      MY_TASKS,
      UNSTARTED_MY_TASK.task.id,
      IN_PROGRESS_STATUS,
    )

    const moved = placed.find(({ task }) => task.id === UNSTARTED_MY_TASK.task.id)

    expect(moved?.status).toBe(IN_PROGRESS_STATUS)
    expect(moved?.task.statusId).toBe(IN_PROGRESS_STATUS.id)
  })

  test('leaves the other tasks and the order as they are', () => {
    const placed = placeMyTask(
      MY_TASKS,
      UNSTARTED_MY_TASK.task.id,
      IN_PROGRESS_STATUS,
    )

    expect(placed.map(({ task }) => task.id)).toEqual(
      MY_TASKS.map(({ task }) => task.id),
    )
    expect(
      placed.filter((myTask, index) => myTask === MY_TASKS[index]),
    ).toHaveLength(MY_TASKS.length - 1)
  })

  test('changes nothing for an unknown task', () => {
    expect(placeMyTask(MY_TASKS, 'nope', IN_PROGRESS_STATUS)).toEqual(MY_TASKS)
  })
})
