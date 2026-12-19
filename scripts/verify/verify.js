import { spawn, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import {
  buildFormatStep,
  needsFullFormat,
  readPrettierRange,
  summarize,
} from './verify.utils.js'
import {
  BASE_BRANCH,
  FULL_FLAG,
  GIT_MAX_BUFFER,
  SEQUENTIAL_STEPS,
  STATIC_STEPS,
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
  const tracked = gitLines([
    'diff',
    '--name-only',
    '--no-renames',
    '--diff-filter=d',
    base,
  ])
  const untracked = gitLines(['ls-files', '--others', '--exclude-standard'])
  const baseRange = readPrettierRange(git(['show', `${base}:package.json`]))

  return { files: [...tracked, ...untracked], baseRange }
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

async function execute({ commands }) {
  const started = Date.now()
  let output = ''

  for (const command of commands) {
    const result = await runCommand(command)

    output += result.output

    if (!result.ok) return { ok: false, output, ms: Date.now() - started }
  }

  return { ok: true, output, ms: Date.now() - started }
}

function buildFormat(isFull) {
  if (isFull) return buildFormatStep({ full: true, files: [] })

  const { files, baseRange } = listChangedFiles()
  const currentRange = readPrettierRange(readFileSync('package.json', 'utf8'))
  const full = needsFullFormat({ changed: files, baseRange, currentRange })

  return buildFormatStep({ full, files })
}

async function run() {
  try {
    const isFull = process.argv.includes(FULL_FLAG)
    const formatStep = buildFormat(isFull)

    console.log(
      `verify: format:check of ${formatStep.detail}, running the checks...`,
    )
    const { text, exitCode } = summarize(
      await runChecks({
        staticSteps: [formatStep, ...STATIC_STEPS],
        sequentialSteps: SEQUENTIAL_STEPS,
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
