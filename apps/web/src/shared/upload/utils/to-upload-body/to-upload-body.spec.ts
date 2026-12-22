import { describe, expect, test } from 'vitest'
import { FILE_RULES } from '@atrium/shared'
import { toUploadBody } from './to-upload-body'

const AVATAR = { purpose: 'avatar' } as const

function makeFile(name: string, type: string, size = 3) {
  return new File([new Uint8Array(size)], name, { type })
}

describe('toUploadBody', () => {
  test('declares the name, the size and the type of the file', () => {
    expect(toUploadBody(AVATAR, makeFile('me.png', 'image/png'))).toEqual({
      purpose: 'avatar',
      name: 'me.png',
      size: 3,
      mime: 'image/png',
    })
  })

  test('takes a document as an attachment of a workspace', () => {
    const body = toUploadBody(
      { purpose: 'attachment', slug: 'ada-lab' },
      makeFile('a.pdf', 'application/pdf'),
    )

    expect(body.purpose).toBe('attachment')
  })

  test.each([
    ['type', makeFile('a.pdf', 'application/pdf')],
    ['size', makeFile('a.png', 'image/png', FILE_RULES.avatar.sizeMax + 1)],
    ['invalid', makeFile('a.png', 'image/png', 0)],
    ['invalid', makeFile(`${'a'.repeat(260)}.png`, 'image/png')],
  ])('refuses with "%s"', (kind, file) => {
    expect(() => toUploadBody(AVATAR, file)).toThrow(
      expect.objectContaining({ kind }),
    )
  })
})
