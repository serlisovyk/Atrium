import type { InfiniteData } from '@tanstack/react-query'
import type { SavedResponse } from '@atrium/shared'
import { removeSavedItem } from '../remove-saved-item'

export function removeSavedItemFromPages(
  data: InfiniteData<SavedResponse> | undefined,
  objectId: string,
) {
  if (!data) return data

  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: removeSavedItem(page, objectId)?.items ?? page.items,
    })),
  }
}
