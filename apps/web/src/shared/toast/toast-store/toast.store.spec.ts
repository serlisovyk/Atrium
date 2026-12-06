import { afterEach, describe, expect, test } from 'vitest'
import { useToastStore } from './toast.store'

afterEach(() => useToastStore.getState().close())

describe('useToastStore', () => {
  test('starts without a message', () => {
    expect(useToastStore.getState().message).toBeNull()
  })

  test('keeps the message it is shown', () => {
    useToastStore.getState().show('Saved')

    expect(useToastStore.getState().message).toBe('Saved')
  })

  test('replaces the shown message with the next one', () => {
    useToastStore.getState().show('Saved')
    useToastStore.getState().show('Deleted')

    expect(useToastStore.getState().message).toBe('Deleted')
  })

  test('forgets the message on close', () => {
    useToastStore.getState().show('Saved')

    useToastStore.getState().close()

    expect(useToastStore.getState().message).toBeNull()
  })
})
