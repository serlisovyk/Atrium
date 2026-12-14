import { describe, expect, test } from 'vitest'
import { PENDING_LINK_ID_PREFIX } from '../../constants'
import { MENU_TASK, STATUSES } from '../../testing'
import { toLinkPreview } from './to-link-preview'

describe('toLinkPreview', () => {
  test('describes the target with the category of its status', () => {
    const status = STATUSES.find(({ id }) => id === MENU_TASK.statusId)

    expect(toLinkPreview(MENU_TASK, STATUSES)).toEqual({
      id: `${PENDING_LINK_ID_PREFIX}${MENU_TASK.id}`,
      key: MENU_TASK.key,
      title: MENU_TASK.title,
      statusCategory: status?.category,
    })
  })

  test('gives nothing when the target is not in the project', () => {
    expect(toLinkPreview(undefined, STATUSES)).toBeUndefined()
  })

  test('gives nothing when the status of the target is unknown', () => {
    expect(toLinkPreview(MENU_TASK, [])).toBeUndefined()
  })
})
