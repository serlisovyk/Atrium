import { AuthProvider } from '@features/auth'
import type { QueryProviderProps } from '../types'
import { QueryProvider } from './query-provider'

export function Providers({ queryClient, children }: QueryProviderProps) {
  return (
    <QueryProvider queryClient={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryProvider>
  )
}
