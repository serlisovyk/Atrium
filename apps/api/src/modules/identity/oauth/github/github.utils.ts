import type { z } from 'zod'
import { OAUTH_PROVIDER } from '@atrium/shared'
import { requestJson, toOAuthEmail, toProfileName } from '../oauth.utils'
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

function toGithubEmail(emails: z.infer<typeof githubEmailsSchema>): string | null {
  const primaryEmail = emails.find(({ primary, verified }) => primary && verified)

  return toOAuthEmail(primaryEmail?.email)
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
    name: toProfileName(name, login),
  }
}
