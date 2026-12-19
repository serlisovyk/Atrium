import { describe, expect, test } from 'vitest'
import { PROJECT } from '@features/projects/testing'
import { SAVED_PROJECT_ITEM, SAVED_TASK_ITEM } from '../../testing'
import { removeSavedItemFromPages } from './remove-saved-item-from-pages'

const META = { page: 1, pageSize: 50 }

const DATA = {
  pages: [
    { ...META, items: [SAVED_TASK_ITEM], total: 2 },
    { ...META, page: 2, items: [SAVED_PROJECT_ITEM], total: 2 },
  ],
  pageParams: [1, 2],
}

describe('removeSavedItemFromPages', () => {
  test('drops the item from the page that holds it, the others stay', () => {
    const result = removeSavedItemFromPages(DATA, PROJECT.id)

    expect(result?.pages.map(({ items }) => items.length)).toEqual([1, 0])
    expect(result?.pageParams).toEqual([1, 2])
  })

  test('has nothing to drop without cached pages', () => {
    expect(removeSavedItemFromPages(undefined, PROJECT.id)).toBeUndefined()
  })
})
