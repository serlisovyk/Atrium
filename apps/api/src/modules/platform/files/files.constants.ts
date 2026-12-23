import { ERROR_CODE, FILE_PURPOSE } from '@atrium/shared'
import { MS_PER_HOUR, MS_PER_MINUTE } from '@shared/constants'

export const FILE_NOT_FOUND_MESSAGE = 'File not found'

export const FILE_CONFIRMATION_RUNNING_MESSAGE = 'The file is being confirmed'

export const TEMPORARY_OBJECT_LEFT_MESSAGE =
  'The temporary object of a file was not removed'

export const FILE_REJECTION_MESSAGE = {
  [ERROR_CODE.FILE_NOT_UPLOADED]: 'The file is not uploaded',
  [ERROR_CODE.FILE_SIZE_MISMATCH]: 'The file is not of the declared size',
  [ERROR_CODE.FILE_TYPE_MISMATCH]: 'The file is not of the declared type',
  [ERROR_CODE.FILE_IMAGE_INVALID]: 'The image cannot be read or is too large',
} as const

export const FILE_UPLOAD_EXPIRES_SECONDS = 5 * 60

export const FILE_CONFIRMATION_LEASE_MS = 2 * MS_PER_MINUTE

export const FILE_PENDING_TTL_MS = 24 * 60 * MS_PER_MINUTE

export const FILE_UNUSED_TTL_MS = 2 * FILE_PENDING_TTL_MS

export const TEXT_IMAGE_UNUSED_TTL_MS = 7 * FILE_PENDING_TTL_MS

export const FILE_LINK_WINDOW_MS = MS_PER_HOUR

export const FILE_LINK_EXPIRES_SECONDS = 2 * 60 * 60

export const FILE_LINK_CACHE_CONTROL = 'private, max-age=3600, immutable'

export const INLINE_DISPOSITION = 'inline'

export const ATTACHMENT_DISPOSITION = 'attachment'

export const FALLBACK_NAME_UNSAFE_PATTERN = /[^ -~]|["\\%]/gu

export const ENCODED_NAME_RESERVED_PATTERN = /['()*]/g

export const FILE_SIGNATURE_BYTES = 64 * 1024

export const MIME_PARAMETERS_PATTERN = /;.*$/

export const IMAGE_PIXELS_MAX = 50_000_000

export const IMAGE_OUTPUT_MIME = 'image/webp'

export const AVATAR_SIDE = 256

export const ICON_SIDE = 256

export const ATTACHMENT_SIDE_MAX = 4096

export const PREVIEW_SIDE_MAX = 480

export const FILE_UPLOAD_RATE_LIMIT = { limit: 30, ttl: MS_PER_MINUTE }

export const IMAGE_RESIZE = {
  [FILE_PURPOSE.AVATAR]: {
    width: AVATAR_SIDE,
    height: AVATAR_SIDE,
    fit: 'cover',
    withoutEnlargement: false,
  },
  [FILE_PURPOSE.WORKSPACE_ICON]: {
    width: ICON_SIDE,
    height: ICON_SIDE,
    fit: 'cover',
    withoutEnlargement: false,
  },
  [FILE_PURPOSE.PROJECT_ICON]: {
    width: ICON_SIDE,
    height: ICON_SIDE,
    fit: 'cover',
    withoutEnlargement: false,
  },
  [FILE_PURPOSE.ATTACHMENT]: {
    width: ATTACHMENT_SIDE_MAX,
    height: ATTACHMENT_SIDE_MAX,
    fit: 'inside',
    withoutEnlargement: true,
  },
  [FILE_PURPOSE.TEXT_IMAGE]: {
    width: ATTACHMENT_SIDE_MAX,
    height: ATTACHMENT_SIDE_MAX,
    fit: 'inside',
    withoutEnlargement: true,
  },
} as const

export const PREVIEW_RESIZE = {
  width: PREVIEW_SIDE_MAX,
  height: PREVIEW_SIDE_MAX,
  fit: 'inside',
  withoutEnlargement: true,
} as const

export const FILE_SELECT = {
  id: true,
  workspaceId: true,
  uploadedById: true,
  purpose: true,
  key: true,
  name: true,
  mime: true,
  size: true,
  status: true,
  previewKey: true,
  createdAt: true,
} as const

export const FILE_LINK_SELECT = {
  id: true,
  purpose: true,
  key: true,
  name: true,
  mime: true,
} as const

export const READY_WORKSPACE_FILE_SELECT = {
  ...FILE_LINK_SELECT,
  uploadedById: true,
} as const

export const FILE_BY_ID_ORDER = [{ id: 'asc' }] as const

export const ASSIGNABLE_FILE_SELECT = {
  purpose: true,
  status: true,
  releasedAt: true,
} as const

export const FILE_PURPOSE_MISMATCH_MESSAGE = 'The file is for another purpose'

export const FILE_NOT_CONFIRMED_MESSAGE = 'The file is not confirmed'
