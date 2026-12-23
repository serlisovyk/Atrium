import { describe, expect, test } from 'vitest'
import { toPlainPictureText } from './to-plain-picture-text'

const REFERENCE = 'atrium-file:2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'

describe('toPlainPictureText', () => {
  test('puts the alt text in place of a stored picture', () => {
    expect(toPlainPictureText(`Plan ![sketch](${REFERENCE}) here`)).toBe(
      'Plan sketch here',
    )
  })

  test('leaves other text and pictures of other sites as they are', () => {
    const text = '# A ![b](https://example.com/b.png)'

    expect(toPlainPictureText(text)).toBe(text)
  })
})
