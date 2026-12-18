export const MENTION_SCHEME = 'user'

export const MENTION_FALLBACK_LABEL = 'user'

export const MENTION_LABEL_SEPARATOR = ' '

export const MENTION_PATTERN =
  /(?<!\\)@\[([^\]\r\n]+)\]\(user:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\)/gi

export const MENTION_UNSAFE_LABEL_PATTERN = /[[\]\\`\r\n]+/g

export const FENCE_OPENING_PATTERN = /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/

export const FENCE_CLOSING_PATTERN = /^ {0,3}(`{3,}|~{3,})[ \t]*\r?\n?$/

export const BACKTICK_RUN_PATTERN = /`+/g

export const NON_LINE_BREAK_PATTERN = /[^\r\n]/g

export const LINE_BREAK_PATTERN = /(?<=\n)/
