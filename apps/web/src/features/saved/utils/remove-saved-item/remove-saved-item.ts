import { SAVED_KIND } from '@atrium/shared'
import type { SavedProjects } from '../../types'

export function removeSavedItem(list: SavedProjects | undefined, objectId: string) {
  if (!list) return list

  return {
    ...list,
    items: list.items.filter((item) => {
      if (item.kind === SAVED_KIND.TASK) return item.task.id !== objectId

      return item.project.id !== objectId
    }),
  }
}
