import { FILE_PURPOSE, FILE_STATUS } from '@atrium/shared'

export const UNUSED_FILE_WHERE = {
  purpose: {
    in: [
      FILE_PURPOSE.AVATAR,
      FILE_PURPOSE.WORKSPACE_ICON,
      FILE_PURPOSE.PROJECT_ICON,
      FILE_PURPOSE.ATTACHMENT,
    ],
  },
  status: FILE_STATUS.READY,
  releasedAt: null,
  avatarOf: null,
  workspaceIconOf: null,
  projectIconOf: null,
  attachment: null,
}

export const TEXT_IMAGE_WHERE = {
  purpose: FILE_PURPOSE.TEXT_IMAGE,
  status: FILE_STATUS.READY,
  releasedAt: null,
}

export const DETACHED_FILE_WHERE = {
  purpose: FILE_PURPOSE.ATTACHMENT,
  attachedAt: { not: null },
  releasedAt: null,
  attachment: null,
}

export const ABANDONED_FILES_BATCH_SIZE = 100

export const FILE_REMOVAL_BATCH_SIZE = 333

export const FILE_OBJECTS_LEFT_MESSAGE = 'Objects of files were not removed'
