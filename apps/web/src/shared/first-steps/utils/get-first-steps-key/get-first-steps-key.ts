import { FIRST_STEPS_KEY_PREFIX } from '../../constants'

export function getFirstStepsKey(userId: string, workspaceId: string) {
  return `${FIRST_STEPS_KEY_PREFIX}${userId}.${workspaceId}`
}
