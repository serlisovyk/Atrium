import { describe, expect, test } from 'vitest'
import { FILE_RULES } from '@atrium/shared'
import { getAttachmentKind } from './get-attachment-kind'

const OFFICE = 'application/vnd.openxmlformats-officedocument'

describe('getAttachmentKind', () => {
  test.each([
    ['image/png', 'picture'],
    ['application/pdf', 'document'],
    ['text/markdown', 'document'],
    ['text/csv', 'spreadsheet'],
    [`${OFFICE}.wordprocessingml.document`, 'document'],
    [`${OFFICE}.spreadsheetml.sheet`, 'spreadsheet'],
    [`${OFFICE}.presentationml.presentation`, 'slides'],
    ['application/vnd.oasis.opendocument.text', 'document'],
    ['application/x-7z-compressed', 'archive'],
    ['application/gzip', 'archive'],
    ['video/mp4', 'video'],
    ['audio/ogg', 'audio'],
    ['application/octet-stream', 'other'],
  ])('reads %s as %s', (mime, kind) => {
    expect(getAttachmentKind(mime)).toBe(kind)
  })

  test('knows every type a task takes', () => {
    const unknown = FILE_RULES.attachment.mimeTypes.filter((mime) => {
      return getAttachmentKind(mime) === 'other'
    })

    expect(unknown).toEqual([])
  })
})
