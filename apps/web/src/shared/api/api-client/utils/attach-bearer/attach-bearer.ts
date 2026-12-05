import type { InternalAxiosRequestConfig } from 'axios'
import { BEARER_PREFIX } from '../../../constants'
import { useAuthStore } from '../../../auth-store'

export function attachBearer(config: InternalAxiosRequestConfig) {
  const accessToken = useAuthStore.getState().accessToken

  if (accessToken === null) return config

  config.headers.set('Authorization', `${BEARER_PREFIX} ${accessToken}`)
  config.sentAccessToken = accessToken

  return config
}
