import { FIELD_ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { useWorkspace } from '@features/workspaces'
import { useLabelsQuery } from '../../queries'
import { keepKnownLabelIds } from '../../utils'

export function useKnownLabelIds(projectKey: string) {
  const { slug } = useWorkspace()

  const { labels = [], refetch } = useLabelsQuery(slug, projectKey)

  const keepKnown = (labelIds: readonly string[]) => {
    return keepKnownLabelIds(labelIds, labels)
  }

  const refreshOnInvalid = (error: unknown) => {
    const { fieldErrors } = parseApiError(error)

    if (fieldErrors.labelIds === FIELD_ERROR_CODE.INVALID) void refetch()
  }

  return { keepKnown, refreshOnInvalid }
}
