export const SKIPPED_FOLDERS = new Set([
  'node_modules',
  '.git',
  '.claude',
  'dist',
  'coverage',
])

export const UNCHECKED_FOLDER = 'ai/superpowers'
export const MARKDOWN_EXTENSION = '.md'
export const README_FILE = 'README.md'
export const LINKED_ROOT_FILES = ['AGENTS.md', 'CLAUDE.md']
export const AI_FOLDER = 'ai/'
export const MAP_INDEX = 'ai/map.md'
export const MAP_FOLDER = 'ai/map/'
export const RULES_FOLDER = 'ai/rules/'
export const DECISIONS_FOLDER = 'ai/decisions/'

export const MAP_LIST_ITEM_LIMIT = 150
export const MAP_TABLE_CELL_LIMIT = 80

const KILOBYTE = 1024

export const HARD_LIMITS = [
  { isLimited: (file) => file === MAP_INDEX, lines: 100, bytes: 6 * KILOBYTE },
  {
    isLimited: (file) => file.startsWith(MAP_FOLDER),
    lines: 120,
    bytes: 8 * KILOBYTE,
  },
  { isLimited: (file) => file === 'AGENTS.md', lines: 100 },
  { isLimited: (file) => file === 'ai/workflow.md', lines: 80 },
]

export const SOFT_LIMITS = [
  { isLimited: (file) => file.startsWith(RULES_FOLDER), lines: 150 },
  {
    isLimited: (file) =>
      file.startsWith(DECISIONS_FOLDER) && !file.endsWith(README_FILE),
    lines: 50,
  },
]

export const WINDOWS_NEWLINE_PATTERN = /\r\n/g
export const FENCE_PATTERN = /^\s*(```|~~~)/
export const LIST_ITEM_PATTERN = /^\s*([-*]|\d+\.)\s+/
export const CONTINUATION_PATTERN = /^\s+[^\s|]/
export const TABLE_DIVIDER_PATTERN = /^\|[\s:|-]+\|?$/
export const TABLE_EDGES_PATTERN = /^\||\|$/g
export const TABLE_CELL_SEPARATOR_PATTERN = /(?<!\\)\|/
export const CODE_SPAN_PATTERN = /`[^`]*`/g
export const LINK_PATTERN = /\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g
export const NOT_A_FILE_LINK_PATTERN = /^([a-z][a-z0-9+.-]*:|#|\/\/)/i
export const LINK_SUFFIX_PATTERN = /[#?]/

export const NO_ISSUES = Object.freeze([])
export const NO_CELLS = Object.freeze([])
