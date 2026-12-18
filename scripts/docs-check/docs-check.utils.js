import { existsSync, readdirSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import {
  AI_FOLDER,
  CONTINUATION_PATTERN,
  FENCE_PATTERN,
  LINK_SUFFIX_PATTERN,
  LINKED_ROOT_FILES,
  LIST_ITEM_PATTERN,
  MAP_FOLDER,
  MAP_INDEX,
  MARKDOWN_EXTENSION,
  NO_CELLS,
  NOT_A_FILE_LINK_PATTERN,
  README_FILE,
  SKIPPED_FOLDERS,
  TABLE_CELL_SEPARATOR_PATTERN,
  TABLE_DIVIDER_PATTERN,
  TABLE_EDGES_PATTERN,
  UNCHECKED_FOLDER,
} from './docs-check.constants.js'

export const toError = (file, line, message) => ({
  level: 'error',
  file,
  line,
  message,
})

export const toWarning = (file, message) => ({
  level: 'warning',
  file,
  line: 1,
  message,
})

export function isMap(file) {
  return file === MAP_INDEX || file.startsWith(MAP_FOLDER)
}

export function hasCheckedLinks(file) {
  return (
    LINKED_ROOT_FILES.includes(file) ||
    file.endsWith(README_FILE) ||
    file.startsWith(AI_FOLDER)
  )
}

const toPosixPath = (path) => path.split(sep).join('/')

export function findMarkdownFiles(root, folder = root) {
  const files = []

  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name)
    const file = toPosixPath(relative(root, path))
    const isSkipped = SKIPPED_FOLDERS.has(entry.name) || file === UNCHECKED_FOLDER

    if (isSkipped) continue

    if (entry.isDirectory()) {
      files.push(...findMarkdownFiles(root, path))
    } else if (entry.name.endsWith(MARKDOWN_EXTENSION)) {
      files.push(file)
    }
  }

  return files
}

export function countLines(text) {
  const lines = text.split('\n')

  if (text.endsWith('\n')) lines.pop()

  return lines.length
}

export function toProseLines(text) {
  const proseLines = []
  let isFenced = false

  text.split('\n').forEach((line, index) => {
    if (FENCE_PATTERN.test(line)) {
      isFenced = !isFenced
    } else if (!isFenced) {
      proseLines.push({ line, number: index + 1 })
    }
  })

  return proseLines
}

export function collectListItems(proseLines) {
  const items = []
  let openItem

  for (const { line, number } of proseLines) {
    if (LIST_ITEM_PATTERN.test(line)) {
      const text = line.replace(LIST_ITEM_PATTERN, '').trim()

      openItem = { number, length: text.length }
      items.push(openItem)
      continue
    }

    if (!openItem || !CONTINUATION_PATTERN.test(line)) {
      openItem = undefined
      continue
    }

    openItem.length += line.trim().length + 1
  }

  return items
}

export function toTableCells(line) {
  const row = line.trim()
  const isTableRow = row.startsWith('|') && !TABLE_DIVIDER_PATTERN.test(row)

  if (!isTableRow) return NO_CELLS

  const cells = row
    .replace(TABLE_EDGES_PATTERN, '')
    .split(TABLE_CELL_SEPARATOR_PATTERN)
    .map((cell) => cell.trim())

  return cells
}

export function isBrokenLink(root, folder, target) {
  if (NOT_A_FILE_LINK_PATTERN.test(target)) return false

  const [path] = target.split(LINK_SUFFIX_PATTERN)

  if (!path) return false

  const decodedPath = decodeURIComponent(path)
  const isFromRoot = decodedPath.startsWith('/')
  const absolutePath = isFromRoot
    ? join(root, decodedPath)
    : resolve(folder, decodedPath)

  return !existsSync(absolutePath)
}
