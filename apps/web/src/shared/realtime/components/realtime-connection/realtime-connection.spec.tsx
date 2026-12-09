import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { useToastStore } from '@shared/toast'

describe('RealtimeConnection', () => {
  test('takes the tab to the login screen with a toast when the server ends the session', async () => {
    const { router } = await renderRoute('/account')

    await waitFor(() => expect(fakeSocket.connect).toHaveBeenCalled())

    act(() => fakeSocket.serverDisconnects('io server disconnect'))

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))

    expect(useToastStore.getState().message).toBe('Сеанс завершено')
  })
})
