import type { QueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { workspaceQueryOptions } from '../../queries'

export async function loadWorkspace(queryClient: QueryClient, slug: string) {
  try {
    const { workspace } = await queryClient.query({
      ...workspaceQueryOptions(slug),
      staleTime: 'static',
    })

    return workspace
  } catch (error) {
    if (parseApiError(error).code === ERROR_CODE.NOT_FOUND) throw notFound()

    throw error
  }
}
