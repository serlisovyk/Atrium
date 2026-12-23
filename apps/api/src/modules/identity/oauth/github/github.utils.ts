import type { z } from 'zod'
import { emailSchema, OAUTH_PROVIDER } from '@atrium/shared'
import { requestJson } from '../oauth.utils'
import type { OAuthProfile } from '../oauth.types'
import { githubEmailsSchema, githubUserSchema } from './github.schema'
import {
  GITHUB_EMAILS_URL,
  GITHUB_HEADERS,
  GITHUB_USER_URL,
} from './github.constants'

function toGithubHeaders(accessToken: string) {
  return { ...GITHUB_HEADERS, Authorization: `Bearer ${accessToken}` }
}

function toGithubName(name: string | null | undefined, login: string): string {
  const trimmedName = name?.trim()

  if (!trimmedName) return login

  return trimmedName
}

function toGithubEmail(emails: z.infer<typeof githubEmailsSchema>): string | null {
  const primaryEmail = emails.find(({ primary, verified }) => primary && verified)

  const { data } = emailSchema.safeParse(primaryEmail?.email)

  return data ?? null
}

export async function fetchGithubProfile(
  accessToken: string,
): Promise<OAuthProfile> {
  const headers = toGithubHeaders(accessToken)

  const [user, emails] = await Promise.all([
    requestJson(GITHUB_USER_URL, { headers }, githubUserSchema),
    requestJson(GITHUB_EMAILS_URL, { headers }, githubEmailsSchema),
  ])

  const { id, login, name } = user

  return {
    provider: OAUTH_PROVIDER.GITHUB,
    providerUserId: String(id),
    email: toGithubEmail(emails),
    name: toGithubName(name, login),
  }
}
