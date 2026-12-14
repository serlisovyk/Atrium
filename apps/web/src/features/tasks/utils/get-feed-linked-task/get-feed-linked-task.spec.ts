import { describe, expect, test } from 'vitest'
import {
  CREATED_EVENT,
  LINK_ADDED_EVENT,
  LINK_REMOVED_EVENT,
  STATUS_EVENT,
} from '../../testing'
import { getFeedLinkedTask } from './get-feed-linked-task'

describe('getFeedLinkedTask', () => {
  test('gives the other task of an added link', () => {
    expect(getFeedLinkedTask(LINK_ADDED_EVENT)).toEqual({
      key: 'WEB-3',
      title: 'Fix the menu',
    })
  })

  test('gives null for a task the reader cannot see', () => {
    expect(getFeedLinkedTask(LINK_REMOVED_EVENT)).toBeNull()
  })

  test('gives undefined for an event that is not about a link', () => {
    expect(getFeedLinkedTask(CREATED_EVENT)).toBeUndefined()
    expect(getFeedLinkedTask(STATUS_EVENT)).toBeUndefined()
  })
})
