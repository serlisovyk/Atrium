import { storage } from '@shared/utils/local-storage'
import type { Draft, DraftBase } from '../../types'

export function writeDraft(key: string, text: string, base?: DraftBase) {
  if (text === '') {
    storage.remove(key)

    return
  }

  const draft: Draft = { text, savedAt: Date.now(), base }

  storage.write(key, JSON.stringify(draft))
}
