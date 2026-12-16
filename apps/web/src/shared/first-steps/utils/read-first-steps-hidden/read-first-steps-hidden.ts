import { storage } from '@shared/utils/local-storage'
import { firstStepsHiddenSchema } from '../../schemas'
import { getFirstStepsKey } from '../get-first-steps-key'

export function readFirstStepsHidden(userId: string, workspaceId: string) {
  const key = getFirstStepsKey(userId, workspaceId)

  return storage.read(key, firstStepsHiddenSchema) !== null
}
