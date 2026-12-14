import { storage } from '@shared/utils/local-storage'

export function removeDraft(key: string) {
  storage.remove(key)
}
