import { storage } from '@shared/utils/local-storage'
import { LANGUAGE_STORAGE_KEY } from '../../constants'
import { languageSchema } from '../../schemas'
import type { Language } from '../../types'

export function readStoredLanguage(): Language | null {
  return storage.read(LANGUAGE_STORAGE_KEY, languageSchema)
}
