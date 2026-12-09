import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { useRealtimeStore } from '@shared/realtime'
import { ConnectionStatus } from './connection-status'

afterEach(() => {
  useRealtimeStore.getState().setOffline(false)
})

describe('ConnectionStatus', () => {
  test('shows nothing while the connection is not lost', () => {
    render(<ConnectionStatus />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('says there is no connection, with an icon that is not read, once it is lost', () => {
    const { container } = render(<ConnectionStatus />)

    act(() => useRealtimeStore.getState().setOffline(true))

    expect(screen.getByRole('status')).toHaveTextContent("Немає з'єднання")
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  test('goes away at once when the connection is back', () => {
    render(<ConnectionStatus />)

    act(() => useRealtimeStore.getState().setOffline(true))
    act(() => useRealtimeStore.getState().setOffline(false))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('speaks English when the language is English', async () => {
    await i18n.changeLanguage('en')

    render(<ConnectionStatus />)

    act(() => useRealtimeStore.getState().setOffline(true))

    expect(screen.getByRole('status')).toHaveTextContent('No connection')
  })
})
