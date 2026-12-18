import { describe, expect } from 'vitest'
import { fc, test } from '@fast-check/vitest'
import { findMentionedUserIds } from '../find-mentioned-user-ids'
import { formatMention } from '../format-mention'
import { findMentions } from './find-mentions'

const PLAIN_TEXT_PATTERN = /^[^`~\\@]*$/

const plainTextArbitrary = fc
  .string()
  .filter((text) => PLAIN_TEXT_PATTERN.test(text))

describe('findMentions properties', () => {
  test.prop([fc.uuid(), fc.string()])(
    'reads back the id of any mention that formatMention wrote',
    (userId, name) => {
      const mentions = findMentions(formatMention(userId, name))

      expect(mentions.map((mention) => mention.userId)).toEqual([userId])
    },
  )

  test.prop([fc.uuid(), fc.string(), plainTextArbitrary, plainTextArbitrary])(
    'finds a written mention among any plain text',
    (userId, name, before, after) => {
      const text = `${before}${formatMention(userId, name)}${after}`

      expect(findMentionedUserIds(text)).toEqual([userId])
    },
  )

  test.prop([fc.uuid(), fc.string(), fc.string()])(
    'finds nothing in a fenced block, whatever is written around it',
    (userId, name, body) => {
      const mention = formatMention(userId, name)

      const text = `\`\`\`\n${body.replaceAll('`', '')}\n${mention}\n\`\`\``

      expect(findMentions(text)).toEqual([])
    },
  )

  test.prop([fc.string()])('never lists a person twice', (text) => {
    const ids = findMentionedUserIds(text)

    expect(new Set(ids).size).toBe(ids.length)
  })
})
