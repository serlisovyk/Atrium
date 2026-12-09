import { AuthProvider } from '@features/auth'
import { RealtimeConnection } from '@shared/realtime'
import type { PropsWithChildren } from 'react'
import { QueryProvider } from './query-provider'

export function Providers({ children }: PropsWithChildren) {
  return (
    <QueryProvider>
      <AuthProvider>
        <RealtimeConnection />
        {children}
      </AuthProvider>
    </QueryProvider>
  )
}
