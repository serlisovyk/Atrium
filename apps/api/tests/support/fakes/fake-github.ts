import { vi } from 'vitest'

export interface GithubEmail {
  email: string
  primary: boolean
  verified: boolean
}

export interface GithubPerson {
  id: number
  login: string
  name: string | null
  emails: GithubEmail[]
}

export const GITHUB_CREDENTIALS = {
  clientId: 'github-client-id',
  clientSecret: 'github-client-secret',
}

export const GITHUB_ACCESS_TOKEN = 'github-access-token'

export const GITHUB_URL = {
  AUTHORIZE: 'https://github.com/login/oauth/authorize',
  TOKEN: 'https://github.com/login/oauth/access_token',
  USER: 'https://api.github.com/user',
  EMAILS: 'https://api.github.com/user/emails?per_page=100',
} as const

export function toGithubPerson(changes: Partial<GithubPerson> = {}): GithubPerson {
  return {
    id: 1001,
    login: 'ada',
    name: 'Ada Lovelace',
    emails: [{ email: 'ada@example.com', primary: true, verified: true }],
    ...changes,
  }
}

export function createFakeGithub() {
  const github = {
    person: toGithubPerson(),
    fetch: vi.fn<typeof fetch>(),
    reset,
  }

  function answer(input: Parameters<typeof fetch>[0]): Promise<Response> {
    const { id, login, name, emails } = github.person
    const answers: Record<string, unknown> = {
      [GITHUB_URL.TOKEN]: {
        access_token: GITHUB_ACCESS_TOKEN,
        token_type: 'bearer',
      },
      [GITHUB_URL.USER]: { id, login, name },
      [GITHUB_URL.EMAILS]: emails,
    }

    const url = input instanceof Request ? input.url : String(input)

    return Promise.resolve(Response.json(answers[url] ?? {}))
  }

  function reset() {
    github.person = toGithubPerson()
    github.fetch.mockReset().mockImplementation(answer)
  }

  reset()

  return github
}
