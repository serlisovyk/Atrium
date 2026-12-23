import { describe, expect, test } from 'vitest'
import { toSavedText } from './to-saved-text'

const DONE = '![Uploading a…](atrium-upload:k1)'

const RUNNING = '![Uploading b…](atrium-upload:k2)'

function isRunning(key: string) {
  return key === 'k2'
}

describe('toSavedText', () => {
  test('drops the lines of placeholders that no upload stands behind', () => {
    expect(toSavedText(`before\n${DONE}\nafter ${DONE}`, isRunning)).toBe(
      'before\nafter ',
    )
  })

  test('holds a text with a running upload', () => {
    expect(toSavedText(`${DONE}\n${RUNNING}`, isRunning)).toBeNull()
  })

  test('leaves other text as it is', () => {
    expect(toSavedText('![a](atrium-file:k2)', isRunning)).toBe(
      '![a](atrium-file:k2)',
    )
  })
})
