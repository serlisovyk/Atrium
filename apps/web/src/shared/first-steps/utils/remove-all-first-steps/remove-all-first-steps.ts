import { storage } from '@shared/utils/local-storage'
import { FIRST_STEPS_KEY_PREFIX } from '../../constants'

export function removeAllFirstSteps() {
  for (const key of storage.keys(FIRST_STEPS_KEY_PREFIX)) storage.remove(key)
}
