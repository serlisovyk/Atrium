import {
  COMMAND_LIMIT,
  MINUTE_MS,
  PATH_SEPARATOR,
  PRETTIER_CONFIG_FILES,
  SECOND_MS,
} from './verify.constants.js'

const quotePath = (file) => `"${file}"`

export function toBatches(files, limit) {
  const batches = []
  let length = 0

  files.forEach((file) => {
    const cost = quotePath(file).length + PATH_SEPARATOR.length

    if (batches.length === 0 || length + cost > limit) {
      batches.push([])
      length = 0
    }

    batches.at(-1).push(file)
    length += cost
  })

  return batches
}

export function readPrettierRange(packageJson) {
  return JSON.parse(packageJson).devDependencies?.prettier
}

export function needsFullFormat({ changed, baseRange, currentRange }) {
  const configChanged = changed.some((file) => PRETTIER_CONFIG_FILES.includes(file))

  return configChanged || baseRange !== currentRange
}

export function buildFormatStep({ full, files, limit = COMMAND_LIMIT }) {
  const name = 'format:check'

  if (full) return { name, detail: 'all files', commands: ['pnpm format:check'] }

  if (files.length === 0) return { name, detail: 'no changed files', commands: [] }

  const commands = toBatches(files, limit).map(
    (batch) =>
      `pnpm exec prettier --check --ignore-unknown ${batch.map(quotePath).join(PATH_SEPARATOR)}`,
  )

  return { name, detail: `${files.length} changed file(s)`, commands }
}

export function formatDuration(ms) {
  if (ms < MINUTE_MS) return `${(ms / SECOND_MS).toFixed(1)}s`

  const minutes = Math.floor(ms / MINUTE_MS)
  const seconds = Math.floor((ms % MINUTE_MS) / SECOND_MS)

  return `${minutes}m ${String(seconds).padStart(2, '0')}s`
}

function toLine({ name, detail, status, ms }) {
  const label = detail ? `${name} (${detail})` : name

  if (status === 'skipped') return `- ${label} skipped`

  const mark = status === 'passed' ? '✓' : '✗'

  return `${mark} ${label} ${formatDuration(ms)}`
}

export function summarize(results) {
  const failed = results.filter(({ status }) => status === 'failed')
  const outputs = failed.map(({ name, output }) => `===== ${name} =====\n${output}`)
  const names = failed.map(({ name }) => name).join(', ')
  const verdict =
    failed.length === 0 ? 'verify: all steps passed' : `verify: failed: ${names}`
  const text = [...outputs, ...results.map(toLine), verdict].join('\n')

  return { text, exitCode: failed.length === 0 ? 0 : 1 }
}
