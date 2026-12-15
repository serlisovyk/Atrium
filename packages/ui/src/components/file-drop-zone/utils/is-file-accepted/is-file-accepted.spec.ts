import { describe, expect, test } from 'vitest'
import { isFileAccepted } from './is-file-accepted'

function makeFile(name: string, type: string) {
  return new File(['x'], name, { type })
}

describe('isFileAccepted', () => {
  test('accepts any file when the list is empty', () => {
    expect(isFileAccepted(makeFile('a.pdf', 'application/pdf'), '')).toBe(true)
  })

  test('matches an exact type', () => {
    expect(isFileAccepted(makeFile('a.png', 'image/png'), 'image/png')).toBe(true)
    expect(isFileAccepted(makeFile('a.jpg', 'image/jpeg'), 'image/png')).toBe(false)
  })

  test('matches a wildcard type', () => {
    expect(isFileAccepted(makeFile('a.webp', 'image/webp'), 'image/*')).toBe(true)
    expect(isFileAccepted(makeFile('a.pdf', 'application/pdf'), 'image/*')).toBe(
      false,
    )
  })

  test('matches an extension, ignoring the case', () => {
    expect(isFileAccepted(makeFile('Photo.PNG', ''), '.png')).toBe(true)
    expect(isFileAccepted(makeFile('photo.png.exe', ''), '.png')).toBe(false)
  })

  test('accepts a file that fits any entry of the list, with spaces around them', () => {
    const accept = 'image/png, .pdf ,text/*'

    expect(isFileAccepted(makeFile('a.pdf', 'application/pdf'), accept)).toBe(true)
    expect(isFileAccepted(makeFile('a.txt', 'text/plain'), accept)).toBe(true)
    expect(isFileAccepted(makeFile('a.zip', 'application/zip'), accept)).toBe(false)
  })

  test('does not take a file without a type for a typed entry', () => {
    expect(isFileAccepted(makeFile('a', ''), 'image/*')).toBe(false)
  })
})
