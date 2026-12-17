import { describe, expect, test } from 'vitest'
import { PROJECT } from '@features/projects/testing'
import { FOOTER_TASK } from '@features/tasks/testing'
import { SAVED_PROJECT_ITEM, SAVED_TASK_ITEM } from '../../testing'
import { removeSavedItem } from './remove-saved-item'

const LIST = { items: [SAVED_TASK_ITEM, SAVED_PROJECT_ITEM] }

describe('removeSavedItem', () => {
  test('drops the item of a task by the id of the task', () => {
    expect(removeSavedItem(LIST, FOOTER_TASK.id)).toEqual({
      items: [SAVED_PROJECT_ITEM],
    })
  })

  test('drops the item of a project by the id of the project', () => {
    expect(removeSavedItem(LIST, PROJECT.id)).toEqual({ items: [SAVED_TASK_ITEM] })
  })

  test('has nothing to drop without a cached list', () => {
    expect(removeSavedItem(undefined, PROJECT.id)).toBeUndefined()
  })
})
