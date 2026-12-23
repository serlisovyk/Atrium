import { isAxiosError } from 'axios'
import {
  ERROR_CODE,
  errorResponseSchema,
  ownedWorkspacesDetailsSchema,
} from '@atrium/shared'
import { NO_OWNED_WORKSPACES } from '../../constants'

export function getOwnedWorkspaces(error: unknown) {
  if (!isAxiosError(error)) return NO_OWNED_WORKSPACES

  const body = errorResponseSchema.safeParse(error.response?.data)

  if (body.data?.error.code !== ERROR_CODE.OWNS_WORKSPACES) {
    return NO_OWNED_WORKSPACES
  }

  const details = ownedWorkspacesDetailsSchema.safeParse(body.data.error.details)

  return details.data?.workspaces ?? NO_OWNED_WORKSPACES
}
