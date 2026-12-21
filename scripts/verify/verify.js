import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import {
  buildFormatStep,
  buildGeneratedStep,
  buildLintStep,
  buildTestStep,
  needsFullFormat,
  needsFullLint,
  readLintVersions,
  readPackage,
  readPrettierRange,
  selectLintFiles,
  selectTestScope,
  summarize,
} from './verify.utils.js'
import {
  BASE_BRANCH,
  BUILD_STEP,
  FULL_FLAG,
  GENERATED_FILES,
  GIT_MAX_BUFFER,
  STATIC_STEPS,
  TYPECHECK_STEP,
  WORKSPACE_FOLDERS,
} from './verify.constants.js'
import { runChecks } from './verify.runner.js'

function git(args) {
  const { error, status, stderr, stdout } = spawnSync('git', args, {
    encoding: 'utf8',
    maxBuffer: GIT_MAX_BUFFER,
  })

  if (error || status !== 0) {
    throw new Error(
      `git ${args.join(' ')} failed: ${error?.message ?? stderr.trim()}`,
    )
  }

  return stdout
}

const gitLines = (args) => git(args).split('\n').filter(Boolean)

function listChangedFiles() {
  const [base] = gitLines(['merge-base', BASE_BRANCH, 'HEAD'])
  const diff = (filter) =>
    gitLines(['diff', '--name-only', '--no-renames', ...filter, base])
  const untracked = gitLines(['ls-files', '--others', '--exclude-standard'])
  const baseJson = git(['show', `${base}:package.json`])

  return {
    files: [...diff(['--diff-filter=d']), ...untracked],
    changed: [...diff([]), ...untracked],
    baseJson,
  }
}

function listPackages() {
  return WORKSPACE_FOLDERS.flatMap((folder) =>
    readdirSync(folder, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() && existsSync(`${folder}/${entry.name}/package.json`),
      )
      .map((entry) =>
        readPackage(
          readFileSync(`${folder}/${entry.name}/package.json`, 'utf8'),
          `${folder}/${entry.name}/`,
        ),
      ),
  )
}

function runCommand(command) {
  return new Promise((resolve) => {
    const chunks = []
    const child = spawn(command, { shell: true })

    child.stdout.on('data', (chunk) => chunks.push(chunk))
    child.stderr.on('data', (chunk) => chunks.push(chunk))
    child.on('error', (error) => {
      chunks.push(Buffer.from(`${error.message}\n`))
      resolve({ ok: false, output: Buffer.concat(chunks).toString() })
    })
    child.on('close', (code) => {
      resolve({ ok: code === 0, output: Buffer.concat(chunks).toString() })
    })
  })
}

async function execute({ commands, hint = '' }) {
  const started = Date.now()
  let output = ''

  for (const command of commands) {
    const result = await runCommand(command)

    output += result.output

    if (!result.ok) {
      const text = hint ? `${output}${hint}\n` : output

      return { ok: false, output: text, ms: Date.now() - started }
    }
  }

  return { ok: true, output, ms: Date.now() - started }
}

function buildChangeSteps(isFull) {
  if (isFull) {
    return {
      formatStep: buildFormatStep({ full: true, files: [] }),
      lintStep: buildLintStep({ full: true, files: [] }),
      testStep: buildTestStep({ full: true }),
    }
  }

  const { files, changed, baseJson } = listChangedFiles()
  const currentJson = readFileSync('package.json', 'utf8')
  const formatFull = needsFullFormat({
    changed: files,
    baseRange: readPrettierRange(baseJson),
    currentRange: readPrettierRange(currentJson),
  })
  const lintFull = needsFullLint({
    changed,
    baseVersions: readLintVersions(baseJson),
    currentVersions: readLintVersions(currentJson),
  })
  const scope = selectTestScope({ changed, packages: listPackages() })

  return {
    formatStep: buildFormatStep({ full: formatFull, files }),
    lintStep: buildLintStep({ full: lintFull, files: selectLintFiles(files) }),
    testStep: buildTestStep({ full: false, scope }),
  }
}

async function run() {
  try {
    const isFull = process.argv.includes(FULL_FLAG)
    const { formatStep, lintStep, testStep } = buildChangeSteps(isFull)

    console.log(
      `verify: format:check of ${formatStep.detail}, lint of ${lintStep.detail}, test of ${testStep.detail}, running the checks...`,
    )
    const { text, exitCode } = summarize(
      await runChecks({
        staticSteps: [formatStep, lintStep, ...STATIC_STEPS],
        sequentialSteps: [
          BUILD_STEP,
          buildGeneratedStep(GENERATED_FILES),
          TYPECHECK_STEP,
          testStep,
        ],
        execute,
      }),
    )

    console.log(text)
    process.exitCode = exitCode
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)

    console.error(`verify: ${message}`)
    process.exitCode = 1
  }
}

void run()
