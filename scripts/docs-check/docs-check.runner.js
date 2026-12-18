import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import {
  collectListItems,
  countLines,
  findMarkdownFiles,
  hasCheckedLinks,
  isBrokenLink,
  isMap,
  toError,
  toProseLines,
  toTableCells,
  toWarning,
} from './docs-check.utils.js'
import {
  CODE_SPAN_PATTERN,
  HARD_LIMITS,
  LINK_PATTERN,
  MAP_LIST_ITEM_LIMIT,
  MAP_TABLE_CELL_LIMIT,
  NO_ISSUES,
  SOFT_LIMITS,
  WINDOWS_NEWLINE_PATTERN,
} from './docs-check.constants.js'

function checkSize(file, text) {
  const lineCount = countLines(text)
  const byteCount = Buffer.byteLength(text)
  const hardLimits = HARD_LIMITS.filter(({ isLimited }) => isLimited(file))
  const softLimits = SOFT_LIMITS.filter(({ isLimited }) => isLimited(file))
  const issues = []

  for (const { lines, bytes } of hardLimits) {
    if (lineCount > lines) {
      const message = `${lineCount} lines, the limit is ${lines}`

      issues.push(toError(file, lines + 1, message))
    }

    if (bytes && byteCount > bytes) {
      const message = `${byteCount} bytes, the limit is ${bytes}`

      issues.push(toError(file, 1, message))
    }
  }

  for (const { lines } of softLimits) {
    if (lineCount > lines) {
      const message = `${lineCount} lines, over the soft limit of ${lines}`

      issues.push(toWarning(file, message))
    }
  }

  return issues
}

function checkListItems(file, proseLines) {
  const items = collectListItems(proseLines)
  const longItems = items.filter(({ length }) => length > MAP_LIST_ITEM_LIMIT)

  const issues = longItems.map(({ number, length }) => {
    const message = `a list item is ${length} characters, the limit is ${MAP_LIST_ITEM_LIMIT}`

    return toError(file, number, message)
  })

  return issues
}

function checkTableCells(file, proseLines) {
  const issues = proseLines.flatMap(({ line, number }) => {
    const cells = toTableCells(line)
    const longCells = cells.filter((cell) => cell.length > MAP_TABLE_CELL_LIMIT)

    const lineIssues = longCells.map((cell) => {
      const message = `a table cell is ${cell.length} characters, the limit is ${MAP_TABLE_CELL_LIMIT}`

      return toError(file, number, message)
    })

    return lineIssues
  })

  return issues
}

function checkMap(file, proseLines) {
  if (!isMap(file)) return NO_ISSUES

  const listIssues = checkListItems(file, proseLines)
  const tableIssues = checkTableCells(file, proseLines)

  return [...listIssues, ...tableIssues]
}

function checkLinks(root, file, proseLines) {
  if (!hasCheckedLinks(file)) return NO_ISSUES

  const folder = dirname(join(root, file))

  const issues = proseLines.flatMap(({ line, number }) => {
    const prose = line.replace(CODE_SPAN_PATTERN, '')
    const targets = [...prose.matchAll(LINK_PATTERN)].map(([, target]) => target)
    const brokenTargets = targets.filter((target) =>
      isBrokenLink(root, folder, target),
    )

    const lineIssues = brokenTargets.map((target) =>
      toError(file, number, `broken link to ${target}`),
    )

    return lineIssues
  })

  return issues
}

function checkFile(root, file) {
  const storedText = readFileSync(join(root, file), 'utf8')
  const text = storedText.replace(WINDOWS_NEWLINE_PATTERN, '\n')
  const proseLines = toProseLines(text)

  const sizeIssues = checkSize(file, text)
  const mapIssues = checkMap(file, proseLines)
  const linkIssues = checkLinks(root, file, proseLines)

  return [...sizeIssues, ...mapIssues, ...linkIssues]
}

export function checkDocs(root) {
  const files = findMarkdownFiles(root).sort()

  const issues = files.flatMap((file) => checkFile(root, file))

  return issues
}
