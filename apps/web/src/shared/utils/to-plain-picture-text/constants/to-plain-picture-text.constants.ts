import { FILE_REFERENCE_SCHEME } from '@atrium/shared'

export const PICTURE_MARKDOWN_PATTERN = new RegExp(
  `!\\[([^\\]]*)\\]\\(${FILE_REFERENCE_SCHEME}[0-9a-fA-F-]+\\)`,
  'g',
)
