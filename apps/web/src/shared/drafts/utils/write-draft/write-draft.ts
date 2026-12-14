import { storage } from '@shared/utils/local-storage'
import type { Draft } from '../../types'

export function writeDraft(key: string, text: string) {
  if (text === '') {
    storage.remove(key)

    return
  }

  const draft: Draft = { text, savedAt: Date.now() }

  storage.write(key, JSON.stringify(draft))
}
