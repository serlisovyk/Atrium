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

  test('has no action unless it is given one', () => {
    useToastStore.getState().show('Saved')

    expect(useToastStore.getState().action).toBeNull()
  })

  test('keeps the action it is shown with, and drops the link', () => {
    const action = { label: 'Undo', onClick: () => undefined }

    useToastStore.getState().show('Saved', { label: 'Open', href: '/task' })
    useToastStore.getState().showWithAction('Deleted', action)

    expect(useToastStore.getState().message).toBe('Deleted')
    expect(useToastStore.getState().action).toBe(action)
    expect(useToastStore.getState().link).toBeNull()
  })

  test('replaces the action with the next message, which has none', () => {
    useToastStore
      .getState()
      .showWithAction('Deleted', { label: 'Undo', onClick: () => undefined })
    useToastStore.getState().show('Saved')

    expect(useToastStore.getState().action).toBeNull()
  })

  test('forgets the action on close', () => {
    useToastStore
      .getState()
      .showWithAction('Deleted', { label: 'Undo', onClick: () => undefined })

    useToastStore.getState().close()

    expect(useToastStore.getState().action).toBeNull()
  })

  test('forgets the message on close', () => {
    useToastStore.getState().show('Saved')

    useToastStore.getState().close()

    expect(useToastStore.getState().message).toBeNull()
  })
})
