import { QueryClientProvider } from '@tanstack/react-query'
import type { QueryProviderProps } from '../../types'

export function QueryProvider({ queryClient, children }: QueryProviderProps) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
