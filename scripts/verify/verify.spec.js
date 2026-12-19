import { describe, expect, it } from 'vitest'
import {
  buildFormatStep,
  formatDuration,
  needsFullFormat,
  readPrettierRange,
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
