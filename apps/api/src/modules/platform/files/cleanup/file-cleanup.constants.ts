import { FILE_PURPOSE, FILE_STATUS } from '@atrium/shared'

export const UNUSED_FILE_WHERE = {
  purpose: {
    in: [
      FILE_PURPOSE.AVATAR,
      FILE_PURPOSE.WORKSPACE_ICON,
      FILE_PURPOSE.PROJECT_ICON,
    ],
  },
  status: FILE_STATUS.READY,
  releasedAt: null,
  avatarOf: null,
  workspaceIconOf: null,
  projectIconOf: null,
}

export const ABANDONED_FILES_BATCH_SIZE = 100

export const FILE_REMOVAL_BATCH_SIZE = 500

export const FILE_OBJECTS_LEFT_MESSAGE = 'Objects of files were not removed'
