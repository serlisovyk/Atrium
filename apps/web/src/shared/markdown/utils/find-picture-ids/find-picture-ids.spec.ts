import { describe, expect, test } from 'vitest'
import { findPictureIds } from './find-picture-ids'

const FIRST_ID = '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'
const SECOND_ID = '3b2e1d58-7c1f-4b2a-8e1c-1d9a7b2f1c03'

describe('findPictureIds', () => {
  test('returns every id of a text once, in a stable order', () => {
    const source = `![b](atrium-file:${SECOND_ID.toUpperCase()}) ![a](atrium-file:${FIRST_ID}) ![a](atrium-file:${FIRST_ID})`

    expect(findPictureIds(source)).toEqual([FIRST_ID, SECOND_ID])
  })

  test('skips what the API would refuse', () => {
    expect(
      findPictureIds('atrium-file:00000000-0000-0000-0000-000000000001 x'),
    ).toEqual([])
    expect(findPictureIds('no pictures')).toEqual([])
  })
})
