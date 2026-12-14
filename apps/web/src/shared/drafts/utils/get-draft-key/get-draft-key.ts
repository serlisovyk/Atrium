import { DRAFT_KEY_PREFIX } from '../../constants'

export function getDraftKey(userId: string, name: string) {
  return `${DRAFT_KEY_PREFIX}${userId}.${name}`
}
