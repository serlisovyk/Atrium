import { storage } from '@shared/utils/local-storage'
import { COMMAND_USAGE_KEY_PREFIX } from '../../constants'

export function removeAllCommandUsage() {
  for (const key of storage.keys(COMMAND_USAGE_KEY_PREFIX)) storage.remove(key)
}
