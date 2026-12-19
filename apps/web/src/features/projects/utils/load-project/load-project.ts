import type { QueryClient } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { parseApiError } from '@shared/api'
import { MISSING_PROJECT_ERROR_CODES } from '../../constants'
import { projectQueryOptions } from '../../queries'

export async function loadProject(
  queryClient: QueryClient,
  slug: string,
  key: string,
) {
  try {
    const { project } = await queryClient.query({
      ...projectQueryOptions(slug, key),
      staleTime: 'static',
    })

    return project
  } catch (error) {
    const { code = '' } = parseApiError(error)

    if (MISSING_PROJECT_ERROR_CODES.includes(code)) throw notFound()

    throw error
  }
}
