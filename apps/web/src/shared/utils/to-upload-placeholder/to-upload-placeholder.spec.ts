import { describe, expect, test } from 'vitest'
import { findUploadPlaceholder } from '../find-upload-placeholder'
import { stripUploadPlaceholders } from '../strip-upload-placeholders'
import { toUploadPlaceholder } from './to-upload-placeholder'

const PLACEHOLDER = toUploadPlaceholder('k1', 'Uploading a.png…')

describe('upload placeholders', () => {
  test('is a picture of the upload scheme', () => {
    expect(PLACEHOLDER).toBe('![Uploading a.png…](atrium-upload:k1)')
  })

  test('is found by its key, with any alt text', () => {
    const text = `a ![renamed](atrium-upload:k1) b ${toUploadPlaceholder('k2', 'two')}`

    expect(findUploadPlaceholder(text, 'k1')).toEqual({ start: 2, end: 30 })
    expect(findUploadPlaceholder(text, 'k3')).toBeNull()
  })

  test('is removed with its line', () => {
    const text = `before\n${PLACEHOLDER}\nafter ${PLACEHOLDER}`

    expect(stripUploadPlaceholders(text)).toBe('before\nafter ')
  })
})
