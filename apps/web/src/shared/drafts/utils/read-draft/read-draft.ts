import { storage } from '@shared/utils/local-storage'
import { draftSchema } from '../../schemas'

export function readDraft(key: string) {
  return storage.read(key, draftSchema)?.text ?? null
}
