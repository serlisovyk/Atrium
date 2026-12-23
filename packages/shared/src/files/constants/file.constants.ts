export const FILE_PURPOSE = {
  AVATAR: 'avatar',
  WORKSPACE_ICON: 'workspace_icon',
  PROJECT_ICON: 'project_icon',
  ATTACHMENT: 'attachment',
  TEXT_IMAGE: 'text_image',
} as const

export const ACCOUNT_FILE_PURPOSES = [FILE_PURPOSE.AVATAR] as const

export const WORKSPACE_FILE_PURPOSES = [
  FILE_PURPOSE.WORKSPACE_ICON,
  FILE_PURPOSE.PROJECT_ICON,
  FILE_PURPOSE.ATTACHMENT,
  FILE_PURPOSE.TEXT_IMAGE,
] as const

export const FILE_STATUS = {
  PENDING: 'pending',
  READY: 'ready',
} as const

export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const

export const TEXT_MIME_TYPES = [
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
] as const

export const ATTACHMENT_MIME_TYPES = [
  ...IMAGE_MIME_TYPES,
  ...TEXT_MIME_TYPES,
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.spreadsheet',
  'application/vnd.oasis.opendocument.presentation',
  'application/zip',
  'application/x-7z-compressed',
  'application/x-rar-compressed',
  'application/gzip',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
] as const

export const IMAGE_FILE_SIZE_MAX = 5 * 1024 * 1024

export const ATTACHMENT_FILE_SIZE_MAX = 25 * 1024 * 1024

export const FILE_RULES = {
  [FILE_PURPOSE.AVATAR]: {
    sizeMax: IMAGE_FILE_SIZE_MAX,
    mimeTypes: IMAGE_MIME_TYPES,
  },
  [FILE_PURPOSE.WORKSPACE_ICON]: {
    sizeMax: IMAGE_FILE_SIZE_MAX,
    mimeTypes: IMAGE_MIME_TYPES,
  },
  [FILE_PURPOSE.PROJECT_ICON]: {
    sizeMax: IMAGE_FILE_SIZE_MAX,
    mimeTypes: IMAGE_MIME_TYPES,
  },
  [FILE_PURPOSE.ATTACHMENT]: {
    sizeMax: ATTACHMENT_FILE_SIZE_MAX,
    mimeTypes: ATTACHMENT_MIME_TYPES,
  },
  [FILE_PURPOSE.TEXT_IMAGE]: {
    sizeMax: IMAGE_FILE_SIZE_MAX,
    mimeTypes: IMAGE_MIME_TYPES,
  },
} as const

export const FILE_NAME_MAX_LENGTH = 255

export const FILE_NAME_PATTERN = /^\P{Cc}+$/u

export const FILE_MIME_MAX_LENGTH = 100

export const FILE_LINKS_MAX = 100

export const FILE_REFERENCE_SCHEME = 'atrium-file:'

export const FILE_REFERENCE_PATTERN = new RegExp(
  `${FILE_REFERENCE_SCHEME}([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})`,
  'g',
)
