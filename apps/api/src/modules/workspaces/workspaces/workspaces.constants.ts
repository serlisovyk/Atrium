import { ICON_FILE_SELECT } from '@modules/platform/files/icons'

export const SLUG_TAKEN_MESSAGE = 'Slug is already taken'

export const OWNER_TRANSFER_TO_SELF_MESSAGE =
  'The owner cannot transfer the workspace to themselves'

export const WORKSPACE_NAME_MISMATCH_MESSAGE =
  'The name does not match the workspace'

export const OWNS_WORKSPACES_MESSAGE =
  'Transfer or delete the workspaces with other members first'

export const DEFAULT_SLUG = 'workspace'

export const FIRST_SLUG_ATTEMPT = 1

export const MAX_SLUG_ATTEMPTS = 100

export const WORKSPACE_ICON_SELECT = { iconFile: ICON_FILE_SELECT } as const
