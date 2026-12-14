import { describe, expect, test } from 'vitest'
import { getTaskItemLabel } from './get-task-item-label'

describe('getTaskItemLabel', () => {
  test('joins the text of the item, formatting included', () => {
    expect(
      getTaskItemLabel({
        type: 'element',
        tagName: 'li',
        properties: {},
        children: [
          { type: 'element', tagName: 'input', properties: {}, children: [] },
          { type: 'text', value: ' Write ' },
          {
            type: 'element',
            tagName: 'strong',
            properties: {},
            children: [{ type: 'text', value: 'a test' }],
          },
        ],
      }),
    ).toBe('Write a test')
  })

  test('skips the nested lists', () => {
    expect(
      getTaskItemLabel({
        type: 'element',
        tagName: 'li',
        properties: {},
        children: [
          { type: 'text', value: 'Parent' },
          {
            type: 'element',
            tagName: 'ul',
            properties: {},
            children: [{ type: 'text', value: 'Child' }],
          },
        ],
      }),
    ).toBe('Parent')
  })
})
