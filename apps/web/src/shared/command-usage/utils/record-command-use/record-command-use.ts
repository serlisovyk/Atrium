import { storage } from '@shared/utils/local-storage'
import { getCommandUsageKey } from '../get-command-usage-key'
import { readCommandUsage } from '../read-command-usage'

export function recordCommandUse(userId: string, commandId: string) {
  const usage = readCommandUsage(userId)

  const count = (usage[commandId] ?? 0) + 1

  storage.write(
    getCommandUsageKey(userId),
    JSON.stringify({ ...usage, [commandId]: count }),
  )
}
