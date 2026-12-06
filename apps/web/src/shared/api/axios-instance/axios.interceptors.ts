import { ERROR_CODE, errorResponseSchema } from '@atrium/shared'
import {
  HttpStatusCode,
  isAxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios'
import { useAuthStore } from '@shared/session'
import { BEARER_PREFIX } from '../constants'
import { refreshAccessToken } from '../refresh-access-token'

function attachBearer(config: InternalAxiosRequestConfig) {
  const { accessToken } = useAuthStore.getState()

  if (accessToken === null) return config

  config.headers.set('Authorization', `${BEARER_PREFIX} ${accessToken}`)
  config.sentAccessToken = accessToken

  return config
}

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

function createUnauthorizedHandler(client: AxiosInstance) {
  return async (error: unknown) => {
    if (!isAxiosError(error)) throw error

    const { config, response } = error

    if (!config || !isTokenRejection(response?.status, response?.data)) throw error

    const { accessToken: currentAccessToken } = useAuthStore.getState()
    const hasSentToken = config.sentAccessToken !== undefined
    const isRetry = config.isRetry === true

    if (!hasSentToken || isRetry || currentAccessToken === null) throw error

    if (currentAccessToken === config.sentAccessToken) {
      await refreshOrKeepError(error)
    }

    return client.request({ ...config, isRetry: true })
  }
}

export function attachInterceptors(client: AxiosInstance) {
  client.interceptors.request.use(attachBearer)
  client.interceptors.response.use(undefined, createUnauthorizedHandler(client))
}
