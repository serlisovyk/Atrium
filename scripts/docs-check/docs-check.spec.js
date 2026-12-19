import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { checkDocs } from './docs-check.runner.js'

let root

const writeDoc = (file, text) => {
  mkdirSync(dirname(join(root, file)), { recursive: true })
  writeFileSync(join(root, file), text)
}

const linesOf = (count) => {
  const lines = Array.from({ length: count }, (_, index) => `line ${index}\n`)

  return lines.join('')
}

const toFinding = ({ level, file, line, message }) => {
  return `${level}: ${file}:${line}: ${message}`
}

const findingsOf = () => {
  const findings = checkDocs(root).map(toFinding)

  return findings
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'docs-check-'))
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('checkDocs', () => {
  it('passes small docs with working links', () => {
    writeDoc(
      'AGENTS.md',
      '[map](ai/map.md), [folder](ai/map/), [anchor](#top), [web](https://a.b)\n',
    )
    writeDoc(
      'ai/map.md',
      '# Map\n\n- `a` holds b\n\n| A | B |\n| - | - |\n| x | y |\n',
    )
    writeDoc('ai/map/packages.md', '# Packages\n')

    expect(checkDocs(root)).toEqual([])
  })

  it('fails a broken relative link with its file and line, skipping code', () => {
    writeDoc(
      'README.md',
      'ok\n[gone](docs/gone.md#part)\n`[code](nope.md)`\n```\n[fence](nope.md)\n```\n',
    )

    expect(checkDocs(root)).toEqual([
      {
        level: 'error',
        file: 'README.md',
        line: 2,
        message: 'broken link to docs/gone.md#part',
      },
    ])
  })

  it('does not check links under ai/superpowers', () => {
    writeDoc('ai/superpowers/plans/plan.md', '[gone](gone.md)\n')

    expect(checkDocs(root)).toEqual([])
  })

  it('fails the hard line limits', () => {
    writeDoc('ai/map.md', linesOf(101))
    writeDoc('ai/map/api.md', linesOf(121))
    writeDoc('AGENTS.md', linesOf(101))
    writeDoc('ai/workflow.md', linesOf(81))

    expect(findingsOf()).toEqual([
      'error: AGENTS.md:101: 101 lines, the limit is 100',
      'error: ai/map.md:101: 101 lines, the limit is 100',
      'error: ai/map/api.md:121: 121 lines, the limit is 120',
      'error: ai/workflow.md:81: 81 lines, the limit is 80',
    ])
  })

  it('fails the byte limit of a map', () => {
    writeDoc('ai/map.md', `${'x'.repeat(6 * 1024)}\n`)

    expect(findingsOf()).toEqual([
      'error: ai/map.md:1: 6145 bytes, the limit is 6144',
    ])
  })

  it('fails a long list item with its continuation and a long table cell in a map', () => {
    writeDoc(
      'ai/map.md',
      `- ${'a'.repeat(100)}\n  ${'b'.repeat(60)}\n\n| h |\n| - |\n| ${'c'.repeat(81)} |\n`,
    )

    expect(findingsOf()).toEqual([
      'error: ai/map.md:1: a list item is 161 characters, the limit is 150',
      'error: ai/map.md:6: a table cell is 81 characters, the limit is 80',
    ])
  })

  it('does not limit list items outside a map', () => {
    writeDoc('ai/rules/style.md', `- ${'a'.repeat(300)}\n`)

    expect(checkDocs(root)).toEqual([])
  })

  it('only warns about a long rules file and a long decision record', () => {
    writeDoc('ai/rules/big.md', linesOf(151))
    writeDoc('ai/decisions/2026-01-01-long.md', linesOf(51))
    writeDoc('ai/decisions/2026-01-02-short.md', linesOf(50))
    writeDoc('ai/decisions/README.md', linesOf(51))

    expect(findingsOf()).toEqual([
      'warning: ai/decisions/2026-01-01-long.md:1: 51 lines, over the soft limit of 50',
      'warning: ai/rules/big.md:1: 151 lines, over the soft limit of 150',
    ])
  })
})
