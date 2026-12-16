import { storage } from '@shared/utils/local-storage'
import { commandUsageSchema } from '../../schemas'
import type { CommandUsage } from '../../types'
import { getCommandUsageKey } from '../get-command-usage-key'

export function readCommandUsage(userId: string): CommandUsage {
  return storage.read(getCommandUsageKey(userId), commandUsageSchema) ?? {}
}
