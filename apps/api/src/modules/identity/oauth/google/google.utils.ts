import { OAUTH_PROVIDER } from '@atrium/shared'
import { requestJson, toOAuthEmail, toProfileName } from '../oauth.utils'
import type { OAuthProfile } from '../oauth.types'
import { googleUserSchema } from './google.schema'
import { GOOGLE_USERINFO_URL } from './google.constants'

export async function fetchGoogleProfile(
  accessToken: string,
): Promise<OAuthProfile> {
  const headers = { Authorization: `Bearer ${accessToken}` }

  const user = await requestJson(GOOGLE_USERINFO_URL, { headers }, googleUserSchema)

  const { sub, name, email, email_verified: emailVerified } = user

  const verifiedEmail = emailVerified === true ? toOAuthEmail(email) : null

  const emailName = verifiedEmail?.split('@')[0] ?? ''

  return {
    provider: OAUTH_PROVIDER.GOOGLE,
    providerUserId: sub,
    email: verifiedEmail,
    name: toProfileName(name, emailName),
  }
}
