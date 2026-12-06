import type { QueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { serverAdminQueryOptions } from '../../queries'

async function readServerAdmin(queryClient: QueryClient) {
  try {
    return await queryClient.query(serverAdminQueryOptions)
  } catch {
    return false
  }
}

export async function requireServerAdmin(queryClient: QueryClient) {
  const isServerAdmin = await readServerAdmin(queryClient)

  if (isServerAdmin) return

  throw notFound()
}
