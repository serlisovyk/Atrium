import { describe, expect, it } from 'vitest'
import {
  buildFormatStep,
  buildGeneratedStep,
  buildLintStep,
  buildTestStep,
  formatDuration,
  needsFullFormat,
  needsFullLint,
  readLintVersions,
  readPackage,
  readPrettierRange,
  selectLintFiles,
  selectTestScope,
  summarize,
  toBatches,
} from './verify.utils.js'
import { runChecks } from './verify.runner.js'

describe('toBatches', () => {
  it('returns no batch for no file', () => {
    expect(toBatches([], 100)).toEqual([])
  })

  it('keeps the files in one batch while they fit', () => {
    expect(toBatches(['a.ts', 'b.ts'], 100)).toEqual([['a.ts', 'b.ts']])
  })

  it('splits at the limit and keeps the order', () => {
    const files = ['aaaa', 'bbbb', 'cccc', 'dddd', 'eeee']

    expect(toBatches(files, 15)).toEqual([
      ['aaaa', 'bbbb'],
      ['cccc', 'dddd'],
      ['eeee'],
    ])
  })

  it('gives a path longer than the limit a batch of its own', () => {
    expect(toBatches(['a', 'long-path-over-the-limit', 'b'], 10)).toEqual([
      ['a'],
      ['long-path-over-the-limit'],
      ['b'],
    ])
  })
})

describe('readPrettierRange', () => {
  it('reads the range of prettier from the dev dependencies', () => {
    const text = JSON.stringify({ devDependencies: { prettier: '^3.10.2' } })

    expect(readPrettierRange(text)).toBe('^3.10.2')
  })

  it('returns nothing when prettier is not listed', () => {
    expect(readPrettierRange('{}')).toBeUndefined()
  })
})

describe('needsFullFormat', () => {
  const range = '^3.10.2'
  const check = (changed, baseRange = range, currentRange = range) =>
    needsFullFormat({ changed, baseRange, currentRange })

  it.each(['.prettierrc', '.prettierignore'])('is true when %s changed', (file) => {
    expect(check(['apps/web/src/a.ts', file])).toBe(true)
  })

  it('is true when the range of prettier changed', () => {
    expect(check(['package.json'], '^3.10.2', '^3.11.0')).toBe(true)
  })

  it('is false for other files with the same range', () => {
    expect(check(['package.json', 'apps/web/.prettierrc.md'])).toBe(false)
  })

  it('is false when nothing changed', () => {
    expect(check([])).toBe(false)
  })
})

describe('buildFormatStep', () => {
  it('runs the full format:check for a full run', () => {
    expect(buildFormatStep({ full: true, files: ['a.ts'] })).toEqual({
      name: 'format:check',
      detail: 'all files',
      commands: ['pnpm format:check'],
    })
  })

  it('checks the changed files in a command per batch', () => {
    const step = buildFormatStep({
      full: false,
      files: ['a b.ts', 'c.ts'],
      limit: 12,
    })

    expect(step.detail).toBe('2 changed file(s)')
    expect(step.commands).toEqual([
      'pnpm exec prettier --check --ignore-unknown "a b.ts"',
      'pnpm exec prettier --check --ignore-unknown "c.ts"',
    ])
  })

  it('has no command when no file changed', () => {
    expect(buildFormatStep({ full: false, files: [] })).toEqual({
      name: 'format:check',
      detail: 'no changed files',
      commands: [],
    })
  })
})

describe('selectLintFiles', () => {
  it.each(['a.js', 'a.cjs', 'a.mjs', 'a.ts', 'a.tsx', 'a.mts'])(
    'keeps %s, a file ESLint checks',
    (file) => {
      expect(selectLintFiles([`apps/web/src/${file}`])).toEqual([
        `apps/web/src/${file}`,
      ])
    },
  )

  it('drops the files ESLint does not check and keeps the order', () => {
    const files = ['b.css', 'z.ts', 'README.md', 'a.json', 'y.tsx', 'c.ts.snap']

    expect(selectLintFiles(files)).toEqual(['z.ts', 'y.tsx'])
  })

  it('is empty for no file', () => {
    expect(selectLintFiles([])).toEqual([])
  })
})

describe('readLintVersions', () => {
  const read = (devDependencies) =>
    readLintVersions(JSON.stringify({ devDependencies }))

  it('reads eslint, its plugins and configs, globals and typescript', () => {
    const versions = read({
      eslint: '^10.0.0',
      'eslint-plugin-perfectionist': '^5.0.0',
      'typescript-eslint': '^8.0.0',
      globals: '^17.0.0',
      typescript: '~6.0.3',
      prettier: '^3.0.0',
      vitest: 'catalog:',
    })

    expect(versions).toContain('eslint@^10.0.0')
    expect(versions).toContain('eslint-plugin-perfectionist@^5.0.0')
    expect(versions).toContain('typescript-eslint@^8.0.0')
    expect(versions).toContain('globals@^17.0.0')
    expect(versions).toContain('typescript@~6.0.3')
    expect(versions).not.toContain('prettier')
    expect(versions).not.toContain('vitest')
  })

  it('does not depend on the order of the entries', () => {
    expect(read({ eslint: '1', globals: '2' })).toBe(
      read({ globals: '2', eslint: '1' }),
    )
  })

  it('is empty without dev dependencies', () => {
    expect(readLintVersions('{}')).toBe('')
  })
})

describe('needsFullLint', () => {
  const versions = 'eslint@^10.0.0'
  const check = (changed, baseVersions = versions, currentVersions = versions) =>
    needsFullLint({ changed, baseVersions, currentVersions })

  it.each(['eslint.config.js', 'eslint.config.mjs', 'eslint.config.ts'])(
    'is true when %s changed',
    (file) => {
      expect(check(['apps/web/src/a.ts', file])).toBe(true)
    },
  )

  it('is true when a lint dependency changed its range', () => {
    expect(check(['package.json'], 'eslint@^10.0.0', 'eslint@^10.1.0')).toBe(true)
  })

  it('is false for a lockfile alone', () => {
    expect(check(['pnpm-lock.yaml'])).toBe(false)
  })

  it('is false for a config of another folder with the same name', () => {
    expect(check(['apps/web/eslint.config.js', 'package.json'])).toBe(false)
  })

  it('is false when nothing changed', () => {
    expect(check([])).toBe(false)
  })
})

describe('buildLintStep', () => {
  it('runs the full lint for a full run', () => {
    expect(buildLintStep({ full: true, files: ['a.ts'] })).toEqual({
      name: 'lint',
      detail: 'all files',
      commands: ['pnpm lint'],
    })
  })

  it('lints the changed files in a command per batch', () => {
    const step = buildLintStep({
      full: false,
      files: ['a b.ts', 'c.ts'],
      limit: 12,
    })

    expect(step.detail).toBe('2 changed file(s)')
    expect(step.commands).toHaveLength(2)
    expect(step.commands[0]).toMatch(
      /^pnpm exec eslint .*--no-warn-ignored "a b\.ts"$/,
    )
    expect(step.commands[1]).toMatch(/ "c\.ts"$/)
  })

  it('keeps the cache of the lint script', () => {
    const [command] = buildLintStep({ full: false, files: ['a.ts'] }).commands

    expect(command).toContain('--cache --cache-strategy content')
    expect(command).toContain('--cache-location node_modules/.cache/eslint/')
  })

  it('has no command when no file changed', () => {
    expect(buildLintStep({ full: false, files: [] })).toEqual({
      name: 'lint',
      detail: 'no changed files',
      commands: [],
    })
  })
})

describe('readPackage', () => {
  it('reads the name and the workspace dependencies', () => {
    const text = JSON.stringify({
      name: '@atrium/web',
      dependencies: { '@atrium/ui': 'workspace:*', react: '^19.0.0' },
      devDependencies: { '@atrium/shared': 'workspace:*', vitest: 'catalog:' },
    })

    expect(readPackage(text, 'apps/web/')).toEqual({
      name: '@atrium/web',
      directory: 'apps/web/',
      dependencies: ['@atrium/ui', '@atrium/shared'],
    })
  })

  it('has no dependency without the fields', () => {
    expect(readPackage('{"name":"@atrium/ui"}', 'packages/ui/')).toEqual({
      name: '@atrium/ui',
      directory: 'packages/ui/',
      dependencies: [],
    })
  })
})

describe('selectTestScope', () => {
  const packages = [
    {
      name: '@atrium/api',
      directory: 'apps/api/',
      dependencies: ['@atrium/shared'],
    },
    {
      name: '@atrium/web',
      directory: 'apps/web/',
      dependencies: ['@atrium/shared', '@atrium/ui'],
    },
    { name: '@atrium/shared', directory: 'packages/shared/', dependencies: [] },
    { name: '@atrium/ui', directory: 'packages/ui/', dependencies: [] },
  ]
  const select = (changed) => selectTestScope({ changed, packages })
  const only = (names, scripts = false) => ({
    everything: false,
    packages: names,
    scripts,
  })

  it('selects web for a change in apps/web', () => {
    expect(select(['apps/web/src/a.module.css'])).toEqual(only(['@atrium/web']))
  })

  it('selects api for a change in apps/api', () => {
    expect(select(['apps/api/src/a.ts'])).toEqual(only(['@atrium/api']))
  })

  it('selects ui and its dependent web for a change in packages/ui', () => {
    expect(select(['packages/ui/src/a.tsx'])).toEqual(
      only(['@atrium/ui', '@atrium/web']),
    )
  })

  it('selects every package for a change in packages/shared', () => {
    expect(select(['packages/shared/src/a.ts'])).toEqual(
      only(['@atrium/api', '@atrium/shared', '@atrium/ui', '@atrium/web']),
    )
  })

  it('selects the script specs for a change in scripts', () => {
    expect(select(['scripts/verify/verify.js'])).toEqual(only([], true))
  })

  it.each([
    'package.json',
    'pnpm-lock.yaml',
    'pnpm-workspace.yaml',
    'tsconfig.base.json',
    'tsconfig.json',
    'vitest.config.js',
    'vitest.config.mts',
    'eslint.config.js',
  ])('selects everything for the root file %s', (file) => {
    expect(select([file])).toEqual({
      everything: true,
      packages: [],
      scripts: true,
    })
  })

  it('does not take a config of a package for a root config', () => {
    expect(select(['apps/web/vitest.config.ts'])).toEqual(only(['@atrium/web']))
  })

  it('selects nothing for docs only', () => {
    expect(select(['ai/rules/git.md', 'README.md', 'apps/web/README.md'])).toEqual(
      only([]),
    )
  })

  it('selects nothing for a file outside every package', () => {
    expect(select(['.github/workflows/ci.yml', '.husky/pre-commit'])).toEqual(
      only([]),
    )
  })

  it('selects nothing for no file', () => {
    expect(select([])).toEqual(only([]))
  })

  it('merges the packages of several files without a repeat', () => {
    expect(
      select([
        'apps/web/src/a.ts',
        'apps/web/src/b.ts',
        'packages/ui/src/a.tsx',
        'scripts/verify/verify.js',
      ]),
    ).toEqual(only(['@atrium/ui', '@atrium/web'], true))
  })

  it('keeps the package of a deleted file in the list', () => {
    expect(select(['apps/api/src/removed.ts'])).toEqual(only(['@atrium/api']))
  })

  it('selects both packages of a file moved between them', () => {
    expect(select(['apps/api/src/moved.ts', 'apps/web/src/moved.ts'])).toEqual(
      only(['@atrium/api', '@atrium/web']),
    )
  })

  it('follows a dependency through another package', () => {
    const chain = [
      { name: 'a', directory: 'packages/a/', dependencies: [] },
      { name: 'b', directory: 'packages/b/', dependencies: ['a'] },
      { name: 'c', directory: 'apps/c/', dependencies: ['b'] },
    ]

    expect(
      selectTestScope({ changed: ['packages/a/x.ts'], packages: chain }),
    ).toEqual(only(['a', 'b', 'c']))
  })
})

describe('buildTestStep', () => {
  const scope = (packages, scripts = false, everything = false) => ({
    everything,
    packages,
    scripts,
  })

  it('runs the whole test with the coverage thresholds for a full run', () => {
    expect(buildTestStep({ full: true, scope: scope([]) })).toEqual({
      name: 'test',
      detail: 'all packages and scripts, with coverage thresholds',
      commands: ['pnpm test:coverage'],
    })
  })

  it('runs the whole test when the scope is everything', () => {
    expect(
      buildTestStep({ full: false, scope: scope([], true, true) }).commands,
    ).toEqual(['pnpm test'])
  })

  it('runs the selected packages in one command and names them', () => {
    expect(
      buildTestStep({ full: false, scope: scope(['@atrium/ui', '@atrium/web']) }),
    ).toEqual({
      name: 'test',
      detail: '@atrium/ui, @atrium/web',
      commands: ['pnpm --filter @atrium/ui --filter @atrium/web test'],
    })
  })

  it('adds the script specs after the packages', () => {
    expect(
      buildTestStep({ full: false, scope: scope(['@atrium/api'], true) }),
    ).toEqual({
      name: 'test',
      detail: '@atrium/api, scripts',
      commands: ['pnpm --filter @atrium/api test', 'pnpm test:scripts'],
    })
  })

  it('runs only the script specs for a change in scripts', () => {
    expect(buildTestStep({ full: false, scope: scope([], true) })).toEqual({
      name: 'test',
      detail: 'scripts',
      commands: ['pnpm test:scripts'],
    })
  })

  it('has no command when no package is affected', () => {
    expect(buildTestStep({ full: false, scope: scope([]) })).toEqual({
      name: 'test',
      detail: 'no affected package',
      commands: [],
    })
  })
})

describe('buildGeneratedStep', () => {
  const files = ['apps/web/src/app/route-tree.gen.ts', 'apps/api/src/other.gen.ts']

  it('compares the generated files with the commit', () => {
    expect(buildGeneratedStep(files)).toMatchObject({
      name: 'generated',
      detail: '2 file(s)',
      commands: [
        'git diff --exit-code HEAD -- "apps/web/src/app/route-tree.gen.ts" "apps/api/src/other.gen.ts"',
      ],
    })
  })

  it('names every file in the hint and says to commit the output as it is', () => {
    const { hint } = buildGeneratedStep(files)

    expect(hint).toContain('apps/web/src/app/route-tree.gen.ts')
    expect(hint).toContain('apps/api/src/other.gen.ts')
    expect(hint).toContain('commit the generator output as it is')
    expect(hint).toContain('no Prettier')
  })

  it('has no command when no file is generated', () => {
    expect(buildGeneratedStep([]).commands).toEqual([])
  })
})

describe('formatDuration', () => {
  it.each([
    [0, '0.0s'],
    [1234, '1.2s'],
    [59_940, '59.9s'],
    [65_000, '1m 05s'],
    [185_000, '3m 05s'],
  ])('formats %i ms as %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text)
  })
})

const step = (name) => ({ name, commands: [`pnpm ${name}`] })

function fakeExecute(failing = []) {
  const started = []
  const execute = async ({ name }) => {
    started.push(name)

    return { ok: !failing.includes(name), output: `output of ${name}`, ms: 10 }
  }

  return { execute, started }
}

const staticSteps = [step('format'), step('lint')]
const sequentialSteps = [step('build'), step('typecheck'), step('test')]

describe('runChecks', () => {
  it('runs the static steps, then the sequence in order', async () => {
    const { execute, started } = fakeExecute()
    const results = await runChecks({ staticSteps, sequentialSteps, execute })

    expect(results.map(({ name, status }) => [name, status])).toEqual([
      ['format', 'passed'],
      ['lint', 'passed'],
      ['build', 'passed'],
      ['typecheck', 'passed'],
      ['test', 'passed'],
    ])
    expect(started.slice(2)).toEqual(['build', 'typecheck', 'test'])
  })

  it('starts every static step before any of them finishes', async () => {
    const running = new Set()
    let peak = 0
    const execute = async ({ name }) => {
      running.add(name)
      peak = Math.max(peak, running.size)
      await Promise.resolve()
      running.delete(name)

      return { ok: true, output: '', ms: 1 }
    }

    await runChecks({ staticSteps, sequentialSteps: [], execute })

    expect(peak).toBe(2)
  })

  it('finishes the static steps but skips the sequence when one fails', async () => {
    const { execute, started } = fakeExecute(['lint'])
    const results = await runChecks({ staticSteps, sequentialSteps, execute })

    expect(results.map(({ name, status }) => [name, status])).toEqual([
      ['format', 'passed'],
      ['lint', 'failed'],
      ['build', 'skipped'],
      ['typecheck', 'skipped'],
      ['test', 'skipped'],
    ])
    expect(started).toEqual(['format', 'lint'])
  })

  it('stops the sequence at the first failed step', async () => {
    const { execute, started } = fakeExecute(['typecheck'])
    const results = await runChecks({ staticSteps, sequentialSteps, execute })

    expect(results.map(({ status }) => status)).toEqual([
      'passed',
      'passed',
      'passed',
      'failed',
      'skipped',
    ])
    expect(started).not.toContain('test')
  })

  it('keeps the output of a step', async () => {
    const { execute } = fakeExecute(['lint'])
    const results = await runChecks({ staticSteps, sequentialSteps, execute })

    expect(results[1]).toMatchObject({ name: 'lint', output: 'output of lint' })
  })
})

describe('summarize', () => {
  const result = (name, status, ms = 1000) => ({
    name,
    status,
    ms,
    output: `out ${name}`,
  })

  it('lists the steps and exits 0 when all passed', () => {
    const { text, exitCode } = summarize([
      result('lint', 'passed'),
      result('test', 'passed', 65_000),
    ])

    expect(exitCode).toBe(0)
    expect(text).toContain('✓ lint 1.0s')
    expect(text).toContain('✓ test 1m 05s')
    expect(text).toContain('verify: all steps passed')
    expect(text).not.toContain('out lint')
  })

  it('names the failed step, shows its whole output and exits 1', () => {
    const { text, exitCode } = summarize([
      result('lint', 'failed'),
      result('build', 'skipped'),
    ])

    expect(exitCode).toBe(1)
    expect(text).toContain('out lint')
    expect(text).toContain('✗ lint 1.0s')
    expect(text).toContain('- build skipped')
    expect(text).toContain('verify: failed: lint')
  })

  it('adds the detail of a step to its line', () => {
    const { text } = summarize([
      { ...result('format:check', 'passed'), detail: 'no changed files' },
    ])

    expect(text).toContain('✓ format:check (no changed files) 1.0s')
  })
})
