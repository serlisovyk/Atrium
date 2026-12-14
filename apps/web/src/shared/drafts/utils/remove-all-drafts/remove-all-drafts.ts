import { storage } from '@shared/utils/local-storage'
import { DRAFT_KEY_PREFIX } from '../../constants'

export function removeAllDrafts() {
  for (const key of storage.keys(DRAFT_KEY_PREFIX)) storage.remove(key)
}
