import { QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { createTestQueryClient } from './create-test-query-client'

export function renderHookWithQuery<Result>(hook: () => Result) {
  const queryClient = createTestQueryClient()

  function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return { ...renderHook(hook, { wrapper: Wrapper }), queryClient }
}
