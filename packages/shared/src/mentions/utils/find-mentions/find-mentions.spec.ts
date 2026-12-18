import { describe, expect, test } from 'vitest'
import { findMentions } from './find-mentions'

const OLENA = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

const OKSANA = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c'

const OLENA_MENTION = `@[Олена](user:${OLENA})`

const OKSANA_MENTION = `@[Oksana](user:${OKSANA})`

describe('findMentions', () => {
  test('finds a mention with its label and its place in the text', () => {
    const text = `Please look, ${OLENA_MENTION}!`

    expect(findMentions(text)).toEqual([
      { userId: OLENA, label: 'Олена', start: 13, end: 13 + OLENA_MENTION.length },
    ])
  })

  test('finds several mentions in the order they are written', () => {
    const text = `${OKSANA_MENTION} and ${OLENA_MENTION}`

    expect(findMentions(text).map(({ userId }) => userId)).toEqual([OKSANA, OLENA])
  })

  test('finds a person mentioned twice twice, each at its own place', () => {
    const text = `${OLENA_MENTION} ${OLENA_MENTION}`

    expect(findMentions(text)).toHaveLength(2)
  })

  test('reads an id written in capitals as the lower-case id', () => {
    const text = `@[Олена](user:${OLENA.toUpperCase()})`

    expect(findMentions(text)[0]?.userId).toBe(OLENA)
  })

  test.each([
    ['an id that is not a UUID', '@[Олена](user:123)'],
    ['an id that is empty', '@[Олена](user:)'],
    ['another scheme', `@[Олена](mailto:${OLENA})`],
    ['a label that is empty', `@[](user:${OLENA})`],
    ['a label that breaks the line', `@[Оле\nна](user:${OLENA})`],
    ['a mention without the at sign', `[Олена](user:${OLENA})`],
    ['an at sign that is escaped', String.raw`\@[Олена](user:${OLENA})`],
    ['a plain at sign', '@Олена'],
    ['a space between the label and the link', `@[Олена] (user:${OLENA})`],
    ['an id with a tail', `@[Олена](user:${OLENA}x)`],
  ])('does not read %s as a mention', (_name, text) => {
    expect(findMentions(text)).toEqual([])
  })

  test.each([
    ['a fenced block', `\`\`\`\n${OLENA_MENTION}\n\`\`\``],
    ['a fenced block with a language', `\`\`\`md\n${OLENA_MENTION}\n\`\`\``],
    ['a tilde fence', `~~~\n${OLENA_MENTION}\n~~~`],
    ['a fence that is never closed', `text\n\`\`\`\n${OLENA_MENTION}`],
    ['a fence of four, closed by five', `\`\`\`\`\n${OLENA_MENTION}\n\`\`\`\`\``],
    ['an inline code span', `\`${OLENA_MENTION}\``],
    ['an inline code span of two backticks', `\`\`a \` ${OLENA_MENTION}\`\``],
  ])('does not read a mention inside %s', (_name, text) => {
    expect(findMentions(text)).toEqual([])
  })

  test('reads a mention after a closed fenced block and after an inline span', () => {
    const text = `\`\`\`\ncode\n\`\`\`\n\`x\` ${OLENA_MENTION}`

    expect(findMentions(text).map(({ userId }) => userId)).toEqual([OLENA])
  })

  test('a line of backticks that closes on the same line is inline code, not a fence', () => {
    const text = `\`\`\`a\`\`\` ${OLENA_MENTION}`

    expect(findMentions(text)).toHaveLength(1)
  })

  test('a tilde fence is not closed by backticks', () => {
    const text = `~~~\n\`\`\`\n${OLENA_MENTION}`

    expect(findMentions(text)).toEqual([])
  })

  test('a lone backtick does not hide a later mention', () => {
    expect(findMentions(`it\`s ${OLENA_MENTION}`)).toHaveLength(1)
  })

  test('an empty text has no mention', () => {
    expect(findMentions('')).toEqual([])
  })
})
