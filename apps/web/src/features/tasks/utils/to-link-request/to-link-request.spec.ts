import { describe, expect, test } from 'vitest'
import { toLinkRequest } from './to-link-request'

describe('toLinkRequest', () => {
  test.each([
    ['blocks', 'blocks'],
    ['relates', 'relates'],
    ['duplicates', 'duplicates'],
  ] as const)('sends «%s» from this task as the source', (group, type) => {
    expect(toLinkRequest(group, 'WEB-7', 'MOB-2')).toEqual({
      projectKey: 'WEB',
      number: 7,
      request: { type, taskKey: 'MOB-2' },
    })
  })

  test.each([
    ['blockedBy', 'blocks'],
    ['duplicatedBy', 'duplicates'],
  ] as const)('sends «%s» from the other task as the source', (group, type) => {
    expect(toLinkRequest(group, 'WEB-7', 'MOB-2')).toEqual({
      projectKey: 'MOB',
      number: 2,
      request: { type, taskKey: 'WEB-7' },
    })
  })
})
