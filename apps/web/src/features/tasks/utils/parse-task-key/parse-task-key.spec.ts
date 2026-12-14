import { describe, expect, test } from 'vitest'
import { parseTaskKey } from './parse-task-key'

describe('parseTaskKey', () => {
  test('splits a task key into the key of its project and its number', () => {
    expect(parseTaskKey('WEB-12')).toEqual({ projectKey: 'WEB', number: 12 })
    expect(parseTaskKey('AB-1')).toEqual({ projectKey: 'AB', number: 1 })
  })
})
