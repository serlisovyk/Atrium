export const UPLOAD_PLACEHOLDER_SCHEME = 'atrium-upload:'

export const UPLOAD_PLACEHOLDER_LINES_PATTERN = new RegExp(
  `!\\[[^\\]\\n]*\\]\\(${UPLOAD_PLACEHOLDER_SCHEME}([a-z0-9]+)\\)\\n?`,
  'g',
)
