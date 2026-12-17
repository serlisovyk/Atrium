import type { SavedResponse } from '@atrium/shared'
import { SAVED_KIND } from '@atrium/shared'

export function removeSavedItem(list: SavedResponse | undefined, objectId: string) {
  if (!list) return list

  return {
    ...list,
    items: list.items.filter((item) => {
      if (item.kind === SAVED_KIND.TASK) return item.task.id !== objectId

      return item.project.id !== objectId
    }),
  }
}
