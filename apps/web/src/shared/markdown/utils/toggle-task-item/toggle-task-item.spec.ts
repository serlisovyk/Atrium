import { describe, expect, test } from 'vitest'
import { toggleTaskItem } from './toggle-task-item'

describe('toggleTaskItem', () => {
  test('checks an open item and opens a checked one', () => {
    expect(toggleTaskItem('- [ ] one', 0)).toBe('- [x] one')
    expect(toggleTaskItem('- [x] one', 0)).toBe('- [ ] one')
    expect(toggleTaskItem('- [X] one', 0)).toBe('- [ ] one')
  })

  test.each(['*', '+', '1.', '12)'])('toggles an item after «%s»', (marker) => {
    expect(toggleTaskItem(`${marker} [ ] one`, 0)).toBe(`${marker} [x] one`)
  })

  test('changes only the item at the offset, identical lines included', () => {
    const source = '- [ ] same\n- [ ] same\n- [ ] same'

    expect(toggleTaskItem(source, 11)).toBe('- [ ] same\n- [x] same\n- [ ] same')
  })

  test('toggles a nested item', () => {
    const source = '- [ ] a\n  - [ ] b'

    expect(toggleTaskItem(source, 10)).toBe('- [ ] a\n  - [x] b')
  })

  test('leaves the text alone when the offset is not a task item', () => {
    expect(toggleTaskItem('- plain\n- [ ] one', 0)).toBe('- plain\n- [ ] one')
    expect(toggleTaskItem('- [ ] one', 99)).toBe('- [ ] one')
  })
})
