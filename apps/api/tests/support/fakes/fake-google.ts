import { vi } from 'vitest'

export interface GooglePerson {
  sub: string
  name?: string
  email?: string
  email_verified?: boolean | string
}

export const GOOGLE_CREDENTIALS = {
  clientId: 'google-client-id',
  clientSecret: 'google-client-secret',
}

export const GOOGLE_ACCESS_TOKEN = 'google-access-token'

export const GOOGLE_ID_TOKEN = 'google-id-token'

export const GOOGLE_URL = {
  AUTHORIZE: 'https://accounts.google.com/o/oauth2/v2/auth',
  TOKEN: 'https://oauth2.googleapis.com/token',
  USERINFO: 'https://openidconnect.googleapis.com/v1/userinfo',
} as const

export function toGooglePerson(changes: Partial<GooglePerson> = {}): GooglePerson {
  return {
    sub: '108000000000000000001',
    name: 'Grace Hopper',
    email: 'grace@example.com',
    email_verified: true,
    ...changes,
  }
}

export function createFakeGoogle() {
  const google = {
    person: toGooglePerson(),
    fetch: vi.fn<typeof fetch>(),
    reset,
  }

  function answer(input: Parameters<typeof fetch>[0]): Promise<Response> {
    const answers: Record<string, unknown> = {
      [GOOGLE_URL.TOKEN]: {
        access_token: GOOGLE_ACCESS_TOKEN,
        id_token: GOOGLE_ID_TOKEN,
        token_type: 'Bearer',
      },
      [GOOGLE_URL.USERINFO]: google.person,
    }

    const url = input instanceof Request ? input.url : String(input)

    return Promise.resolve(Response.json(answers[url] ?? {}))
  }

  function reset() {
    google.person = toGooglePerson()
    google.fetch.mockReset().mockImplementation(answer)
  }

  reset()

  return google
}
