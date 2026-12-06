import { isAxiosError } from 'axios'
import { FIRST_SERVER_ERROR_STATUS, MAX_QUERY_RETRIES } from '../../constants'

export function shouldRetryQuery(failureCount: number, error: unknown) {
  if (failureCount >= MAX_QUERY_RETRIES) return false

  if (!isAxiosError(error)) return false

  const status = error.response?.status

  if (status === undefined) return true

  return status >= FIRST_SERVER_ERROR_STATUS
}
