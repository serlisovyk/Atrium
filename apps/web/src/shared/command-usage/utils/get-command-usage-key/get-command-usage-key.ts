import { COMMAND_USAGE_KEY_PREFIX } from '../../constants'

export function getCommandUsageKey(userId: string) {
  return `${COMMAND_USAGE_KEY_PREFIX}${userId}`
}
