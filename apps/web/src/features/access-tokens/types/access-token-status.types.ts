import type { ACCESS_TOKEN_STATUS } from '../constants'

export type AccessTokenStatus =
  (typeof ACCESS_TOKEN_STATUS)[keyof typeof ACCESS_TOKEN_STATUS]
