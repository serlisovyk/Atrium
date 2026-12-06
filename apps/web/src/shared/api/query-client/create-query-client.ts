import { MutationCache, QueryClient } from '@tanstack/react-query'
import type { CreateQueryClientConfig } from './types'
import { shouldRetryQuery } from './utils'

export function createQueryClient(config: CreateQueryClientConfig = {}) {
  const queryClient: QueryClient = new QueryClient({
    ...config,
    defaultOptions: {
      ...config.defaultOptions,
      queries: { retry: shouldRetryQuery, ...config.defaultOptions?.queries },
    },
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _onMutateResult, { meta }) => {
        meta?.removes?.forEach((queryKey) => {
          queryClient.removeQueries({ queryKey })
        })

        const invalidations = meta?.invalidates?.map((queryKey) => {
          return queryClient.invalidateQueries({ queryKey })
        })

        return Promise.all(invalidations ?? [])
      },
    }),
  })

  return queryClient
}
