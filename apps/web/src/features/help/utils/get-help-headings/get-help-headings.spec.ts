import { describe, expect, test } from 'vitest'
import { getHelpHeadings } from './get-help-headings'

describe('getHelpHeadings', () => {
  test('lists the second and third level headings in order', () => {
    const text = '# Title\n\nIntro\n\n## First\n\ntext\n\n### Nested\n\n## Second\n'

    expect(getHelpHeadings(text)).toEqual(['First', 'Nested', 'Second'])
  })

  test('skips a line that looks like a heading inside a code fence', () => {
    const text = '## Real\n\n```md\n## Not a heading\n```\n\n## After\n'

    expect(getHelpHeadings(text)).toEqual(['Real', 'After'])
  })

  test('ignores deeper headings and hashes without a space', () => {
    expect(getHelpHeadings('#### Deep\n##Tight\n## Kept ##\n')).toEqual(['Kept'])
  })
})
