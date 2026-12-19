import { PASSWORD_RESET_SEGMENT } from '@modules/identity/password-reset'
import { HEALTH_SEGMENT } from '@modules/platform/system'
import { INVITE_LINK_SEGMENT } from '@modules/workspaces/invites'
import type { LogPaths } from '@common/logger'
import { API_PREFIX } from '@shared/constants'

export const REQUEST_LOG_PATHS: LogPaths = {
  secretSegments: [INVITE_LINK_SEGMENT, PASSWORD_RESET_SEGMENT],
  quietPaths: [`/${API_PREFIX}/${HEALTH_SEGMENT}`],
}
