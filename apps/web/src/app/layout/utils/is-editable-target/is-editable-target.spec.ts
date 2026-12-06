import { describe, expect, test } from 'vitest'
import { isEditableTarget } from './is-editable-target'

function build(html: string) {
  const host = document.createElement('div')

  host.innerHTML = html

  return host.firstElementChild
}

describe('isEditableTarget', () => {
  test.each(['<input>', '<textarea></textarea>', '<select></select>'])(
    'is true for %s',
    (html) => {
      expect(isEditableTarget(build(html))).toBe(true)
    },
  )

  test('is true for an element inside editable content', () => {
    const editable = build('<div contenteditable="true"><b>text</b></div>')

    expect(isEditableTarget(editable?.firstElementChild ?? null)).toBe(true)
  })

  test('is false for a button, a link and non-editable content', () => {
    expect(isEditableTarget(build('<button></button>'))).toBe(false)
    expect(isEditableTarget(build('<a href="/"></a>'))).toBe(false)
    expect(isEditableTarget(build('<div contenteditable="false"></div>'))).toBe(
      false,
    )
  })

  test('is false when the target is not an element', () => {
    expect(isEditableTarget(null)).toBe(false)
    expect(isEditableTarget(window)).toBe(false)
  })
})
