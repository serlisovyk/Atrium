import { createQueryClient } from '@shared/api'

export function createTestQueryClient() {
  return createQueryClient({ defaultOptions: { queries: { retry: false } } })
}
