import { focusManager } from '@tanstack/react-query'
import { act } from '@testing-library/react'
import { vi } from 'vitest'

const SUSPENSE_STALE_TIME_MS = 1000

export async function refocusWindow() {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(Date.now() + SUSPENSE_STALE_TIME_MS * 2)

  await act(async () => {
    focusManager.setFocused(false)
    focusManager.setFocused(true)

    await Promise.resolve()
  })
}
