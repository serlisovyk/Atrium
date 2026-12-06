import '@tanstack/react-query'
import type { QueryKey } from '@tanstack/react-query'

interface AppMutationMeta extends Record<string, unknown> {
  removes?: QueryKey[]
  invalidates?: QueryKey[]
}

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: AppMutationMeta
  }
}
