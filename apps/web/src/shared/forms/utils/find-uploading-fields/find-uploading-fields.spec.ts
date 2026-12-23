import { describe, expect, test } from 'vitest'
import { findUploadingFields } from './find-uploading-fields'

describe('findUploadingFields', () => {
  test('names the fields that hold a picture still uploading', () => {
    const values = {
      title: 'a',
      description: '![Uploading…](atrium-upload:k1)',
      priority: 2,
    }

    expect(
      findUploadingFields(
        ['title', 'description', 'priority'],
        values,
        (key) => key === 'k1',
      ),
    ).toEqual(['description'])
  })

  test('names no field when no upload is running', () => {
    const values = { description: '![Uploading…](atrium-upload:k1)' }

    expect(findUploadingFields(['description'], values, () => false)).toEqual([])
  })
})
