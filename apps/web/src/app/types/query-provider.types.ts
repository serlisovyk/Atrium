import type { QueryClient } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'

export interface QueryProviderProps extends PropsWithChildren {
  queryClient: QueryClient
}
