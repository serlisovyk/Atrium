import {
  ALL_PACKAGES_FOLDERS,
  COMMAND_LIMIT,
  DOCS_FILE_PATTERN,
  DOCS_FOLDER,
  ESLINT_COMMAND,
  ESLINT_CONFIG_PATTERN,
  LINT_DEPENDENCY_PATTERN,
  LINT_FILE_PATTERN,
  MINUTE_MS,
  PACKAGE_SEPARATOR,
  PATH_SEPARATOR,
  PRETTIER_CONFIG_FILES,
  ROOT_CONFIG_PATTERN,
  SCRIPTS_FOLDER,
  SECOND_MS,
  WORKSPACE_SCOPE,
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

function buildFilesStep({ name, fullCommand, command, full, files, limit }) {
  if (full) return { name, detail: 'all files', commands: [fullCommand] }

  if (files.length === 0) return { name, detail: 'no changed files', commands: [] }

  const commands = toBatches(files, limit).map(
    (batch) => `${command} ${batch.map(quotePath).join(PATH_SEPARATOR)}`,
  )

  return { name, detail: `${files.length} changed file(s)`, commands }
}

export function buildFormatStep({ full, files, limit = COMMAND_LIMIT }) {
  return buildFilesStep({
    name: 'format:check',
    fullCommand: 'pnpm format:check',
    command: 'pnpm exec prettier --check --ignore-unknown',
    full,
    files,
    limit,
  })
}

export function selectLintFiles(files) {
  return files.filter((file) => LINT_FILE_PATTERN.test(file))
}

export function readLintVersions(packageJson) {
  const dependencies = JSON.parse(packageJson).devDependencies ?? {}

  return Object.entries(dependencies)
    .filter(([name]) => LINT_DEPENDENCY_PATTERN.test(name))
    .map(([name, range]) => `${name}@${range}`)
    .sort()
    .join('\n')
}

export function needsFullLint({ changed, baseVersions, currentVersions }) {
  const configChanged = changed.some((file) => ESLINT_CONFIG_PATTERN.test(file))

  return configChanged || baseVersions !== currentVersions
}

export function buildLintStep({ full, files, limit = COMMAND_LIMIT }) {
  return buildFilesStep({
    name: 'lint',
    fullCommand: 'pnpm lint',
    command: ESLINT_COMMAND,
    full,
    files,
    limit,
  })
}

export function buildGeneratedStep(files) {
  const name = 'generated'

  if (files.length === 0) return { name, detail: 'no generated file', commands: [] }

  const hint = [
    `verify: ${files.join(', ')} differs from what the build generates.`,
    'Generated files are committed as the generator writes them:',
    'run `pnpm build`, then commit the generator output as it is (no Prettier on it).',
  ].join('\n')

  return {
    name,
    detail: `${files.length} file(s)`,
    commands: [
      `git diff --exit-code HEAD -- ${files.map(quotePath).join(PATH_SEPARATOR)}`,
    ],
    hint,
  }
}

export function readPackage(packageJson, directory) {
  const { name, dependencies = {}, devDependencies = {} } = JSON.parse(packageJson)
  const own = [...Object.keys(dependencies), ...Object.keys(devDependencies)]

  return {
    name,
    directory,
    dependencies: own.filter((dependency) => dependency.startsWith(WORKSPACE_SCOPE)),
  }
}

function addDependents(selected, packages) {
  const dependents = packages.filter(
    ({ name, dependencies }) =>
      !selected.has(name) &&
      dependencies.some((dependency) => selected.has(dependency)),
  )

  dependents.forEach(({ name }) => selected.add(name))

  return dependents.length > 0
}

const isDocs = (file) => file.startsWith(DOCS_FOLDER) || DOCS_FILE_PATTERN.test(file)

export function selectTestScope({ changed, packages }) {
  if (changed.some((file) => ROOT_CONFIG_PATTERN.test(file))) {
    return { everything: true, packages: [], scripts: true }
  }

  const code = changed.filter((file) => !isDocs(file))
  const touchesAll = code.some((file) =>
    ALL_PACKAGES_FOLDERS.some((folder) => file.startsWith(folder)),
  )
  const selected = new Set(
    packages
      .filter(
        ({ directory }) =>
          touchesAll || code.some((file) => file.startsWith(directory)),
      )
      .map(({ name }) => name),
  )

  let isGrowing = true

  while (isGrowing) isGrowing = addDependents(selected, packages)

  return {
    everything: false,
    packages: [...selected].sort(),
    scripts: code.some((file) => file.startsWith(SCRIPTS_FOLDER)),
  }
}

export function buildTestStep({ full, scope }) {
  const name = 'test'

  if (full) {
    return {
      name,
      detail: 'all packages and scripts, with coverage thresholds',
      commands: ['pnpm test:coverage'],
    }
  }

  if (scope.everything) {
    return { name, detail: 'all packages and scripts', commands: ['pnpm test'] }
  }

  const labels = scope.scripts ? [...scope.packages, 'scripts'] : scope.packages

  if (labels.length === 0) {
    return { name, detail: 'no affected package', commands: [] }
  }

  const filters = scope.packages
    .map((packageName) => `--filter ${packageName}`)
    .join(PATH_SEPARATOR)
  const commands = [
    ...(scope.packages.length > 0 ? [`pnpm ${filters} test`] : []),
    ...(scope.scripts ? ['pnpm test:scripts'] : []),
  ]

  return { name, detail: labels.join(PACKAGE_SEPARATOR), commands }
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
