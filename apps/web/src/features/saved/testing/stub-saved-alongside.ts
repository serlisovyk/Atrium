import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import type { createSavedApi } from './stub-saved-api'

export function stubSavedAlongside(
  fetchMock: ReturnType<typeof stubFetchHandler>,
  saved: ReturnType<typeof createSavedApi>,
) {
  return stubFetchHandler((request) => saved.answer(request) ?? fetchMock(request))
}
