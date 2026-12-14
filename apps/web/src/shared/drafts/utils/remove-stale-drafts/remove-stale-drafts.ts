import { storage } from '@shared/utils/local-storage'
import { DRAFT_KEY_PREFIX, DRAFT_MAX_AGE_MS } from '../../constants'
import { draftSchema } from '../../schemas'

export function removeStaleDrafts() {
  const oldestKept = Date.now() - DRAFT_MAX_AGE_MS

  for (const key of storage.keys(DRAFT_KEY_PREFIX)) {
    const draft = storage.read(key, draftSchema)

    if (draft === null || draft.savedAt < oldestKept) storage.remove(key)
  }
}
