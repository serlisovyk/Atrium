import type { QueryClientConfig } from '@tanstack/react-query'

export type CreateQueryClientConfig = Omit<QueryClientConfig, 'mutationCache'>
