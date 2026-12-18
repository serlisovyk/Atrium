import { describe, expect, test } from 'vitest'
import { findMentionTrigger } from './find-mention-trigger'

describe('findMentionTrigger', () => {
  test.each([
    ['@', 1, { start: 0, query: '' }],
    ['@Ол', 3, { start: 0, query: 'Ол' }],
    ['Hi @Ол', 6, { start: 3, query: 'Ол' }],
    ['Hi\n@Ол', 6, { start: 3, query: 'Ол' }],
    ['(@Ол', 4, { start: 1, query: 'Ол' }],
    ['Hi @Олена Ко', 12, { start: 3, query: 'Олена Ко' }],
    ['@Ол @Ко', 7, { start: 4, query: 'Ко' }],
  ])('finds the trigger of %j with the caret at %i', (text, caret, trigger) => {
    expect(findMentionTrigger(text, caret)).toEqual(trigger)
  })

  test('reads only the text before the caret', () => {
    expect(findMentionTrigger('@Олена rest', 3)).toEqual({
      start: 0,
      query: 'Ол',
    })
  })

  test.each([
    ['an at sign inside a word', 'mail@Ол', 7],
    ['no at sign', 'Hello', 5],
    ['a space right after the at sign', '@ Ол', 4],
    ['a space at the end of the query', '@Олена ', 7],
    ['a line break in the query', '@Олена\nКо', 9],
    ['a bracket, the mention already written', '@[Олена](user:x', 15],
    ['a query longer than the API takes', `@${'a'.repeat(101)}`, 102],
  ])('finds none for %s', (_name, text, caret) => {
    expect(findMentionTrigger(text, caret)).toBeNull()
  })
})
