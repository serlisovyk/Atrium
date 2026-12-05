import type { InternalAxiosRequestConfig } from 'axios'
import { BEARER_PREFIX } from '../../../constants'
import { accessTokenStore } from '../../../access-token'

export function attachBearer(config: InternalAxiosRequestConfig) {
  const accessToken = accessTokenStore.get()

  if (accessToken === null) return config

  config.headers.set('Authorization', `${BEARER_PREFIX} ${accessToken}`)
  config.sentAccessToken = accessToken

  return config
}
