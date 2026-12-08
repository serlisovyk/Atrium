import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const summaryCss = readFileSync(
  join(import.meta.dirname, 'workspace-summary.module.css'),
  'utf8',
)

describe('WorkspaceSummary styles', () => {
  test('is separated from its column by a subtle border in both schemes', () => {
    const rule = /^[.]summary *{([^}]*)}/m.exec(summaryCss)?.[1]

    expect(rule).toMatch(
      /border: *var[(]--border-width[)] solid var[(]--color-border-subtle[)];/,
    )
  })
})
