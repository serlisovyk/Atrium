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

  test('has no link unless it is given one', () => {
    useToastStore.getState().show('Saved')

    expect(useToastStore.getState().link).toBeNull()
  })

  test('keeps the link it is shown with', () => {
    useToastStore.getState().show('Saved', { label: 'Open', href: '/task' })

    expect(useToastStore.getState().link).toEqual({ label: 'Open', href: '/task' })
  })

  test('replaces the link with the next message, which has none', () => {
    useToastStore.getState().show('Saved', { label: 'Open', href: '/task' })
    useToastStore.getState().show('Deleted')

    expect(useToastStore.getState().link).toBeNull()
  })

  test('forgets the link on close', () => {
    useToastStore.getState().show('Saved', { label: 'Open', href: '/task' })

    useToastStore.getState().close()

    expect(useToastStore.getState().link).toBeNull()
  })

  test('forgets the message on close', () => {
    useToastStore.getState().show('Saved')

    useToastStore.getState().close()

    expect(useToastStore.getState().message).toBeNull()
  })
})
