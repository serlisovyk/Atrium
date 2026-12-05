import { ERROR_CODE, errorResponseSchema } from '@atrium/shared'
import { HttpStatusCode, isAxiosError, type AxiosInstance } from 'axios'
import { useAuthStore } from '../../../auth-store'
import { refreshAccessToken } from '../../../refresh-access-token'

function isTokenRejection(status: number | undefined, body: unknown) {
  if (status !== HttpStatusCode.Unauthorized) return false

  const { data: errorResponse } = errorResponseSchema.safeParse(body)

  return errorResponse?.error.code === ERROR_CODE.UNAUTHORIZED
}

async function refreshOrKeepError(error: unknown) {
  try {
    await refreshAccessToken()
  } catch {
    throw error
  }
}

export function createUnauthorizedHandler(client: AxiosInstance) {
  return async (error: unknown) => {
    if (!isAxiosError(error)) {
      throw error
    }

    const { config, response } = error

    if (!config || !isTokenRejection(response?.status, response?.data)) {
      throw error
    }

    const currentAccessToken = useAuthStore.getState().accessToken
    const hasSentToken = config.sentAccessToken !== undefined
    const isRetry = config.isRetry === true

    if (!hasSentToken || isRetry || currentAccessToken === null) {
      throw error
    }

    if (currentAccessToken === config.sentAccessToken) {
      await refreshOrKeepError(error)
    }

    return client.request({ ...config, isRetry: true })
  }
}
