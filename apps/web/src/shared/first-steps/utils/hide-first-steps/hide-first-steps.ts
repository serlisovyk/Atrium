import { storage } from '@shared/utils/local-storage'
import { FIRST_STEPS_HIDDEN_VALUE } from '../../constants'
import { getFirstStepsKey } from '../get-first-steps-key'

export function hideFirstSteps(userId: string, workspaceId: string) {
  storage.write(getFirstStepsKey(userId, workspaceId), FIRST_STEPS_HIDDEN_VALUE)
}
