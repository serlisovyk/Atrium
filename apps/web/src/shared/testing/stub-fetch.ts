import { stubFetchHandler } from './stub-fetch-handler'

export function stubFetch(status: number, body: unknown) {
  return stubFetchHandler(() => Response.json(body, { status }))
}
