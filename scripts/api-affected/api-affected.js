import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { toPosixPath } from './api-affected.utils.js'
import {
  ALL_SPECS,
  API_ROOT,
  BASE_BRANCH,
  INTEGRATION_FOLDER,
  INTEGRATION_SPEC_SUFFIX,
} from './api-affected.constants.js'
import { selectSpecs } from './api-affected.runner.js'

function git(args) {
  const { error, status, stderr, stdout } = spawnSync('git', args, {
    encoding: 'utf8',
  })

  if (error || status !== 0) {
    throw new Error(
      `git ${args.join(' ')} failed: ${error?.message ?? stderr.trim()}`,
    )
  }

  return stdout.split('\n').filter(Boolean)
}

function listChangedFiles(root) {
  const [base] = git(['-C', root, 'merge-base', BASE_BRANCH, 'HEAD'])
  const tracked = git(['-C', root, 'diff', '--name-only', '--no-renames', base])
  const untracked = git(['-C', root, 'ls-files', '--others', '--exclude-standard'])

  return [...tracked, ...untracked]
}

function listSpecs(root) {
  const files = readdirSync(join(root, INTEGRATION_FOLDER), { recursive: true })

  return files
    .map((file) => `${INTEGRATION_FOLDER}${toPosixPath(file)}`)
    .filter((file) => file.endsWith(INTEGRATION_SPEC_SUFFIX))
}

function runVitest(root, paths) {
  const args = ['exec', 'vitest', 'run', '--project', 'integration', ...paths]
  const { status } = spawnSync('pnpm', args, {
    cwd: join(root, API_ROOT),
    shell: true,
    stdio: 'inherit',
  })

  return status ?? 1
}

function run() {
  try {
    const [root] = git(['rev-parse', '--show-toplevel'])
    const changed = listChangedFiles(root)
    const selected = selectSpecs(changed, listSpecs(root))

    if (selected === ALL_SPECS) {
      console.log(
        'test:integration:affected: a shared file changed, running the full suite',
      )
      process.exitCode = runVitest(root, [])

      return
    }

    if (selected.length === 0) {
      console.log(
        `test:integration:affected: no spec is affected by ${changed.length} file(s)`,
      )

      return
    }

    console.log(
      `test:integration:affected: running ${selected.length} affected spec(s)`,
    )
    selected.forEach((spec) => console.log(`  ${spec}`))
    process.exitCode = runVitest(
      root,
      selected.map((spec) => spec.slice(API_ROOT.length)),
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)

    console.error(`test:integration:affected: ${message}`)
    process.exitCode = 1
  }
}

void run()
