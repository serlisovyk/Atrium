import { FILE_LINK_SELECT } from '../files.constants'

export const ATTACHMENT_FILE_SELECT = {
  select: { ...FILE_LINK_SELECT, size: true, previewKey: true },
} as const
