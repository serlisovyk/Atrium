import type { Request } from 'express'
import type { OAuthErrorCode, OAuthProvider } from '@atrium/shared'

export interface OAuthProfile {
  provider: OAuthProvider
  providerUserId: string
  email: string | null
  name: string
}

export interface VerifiedOAuthProfile extends OAuthProfile {
  email: string
}

export interface OAuthRefusal {
  errorCode: OAuthErrorCode
}

export type OAuthOutcome = OAuthProfile | OAuthRefusal

export interface OAuthRequest extends Request {
  oauthOutcome: OAuthOutcome
}

export interface OAuthFlow {
  state: string
  codeVerifier: string
}

export type OAuthStateStored = (error: Error | null, state: string | null) => void

export type OAuthStateVerified = (
  error: Error | null,
  codeVerifier: string | false,
  state: null,
) => void

export type OAuthProfileDone = (error: Error | null, profile?: OAuthProfile) => void

export type OAuthTokenDone = (
  error: unknown,
  accessToken: string,
  refreshToken: string,
) => void

export type OAuthTokenExchange = (
  code: string,
  params: Record<string, string>,
  done: OAuthTokenDone,
) => void

export interface OAuthCompletion {
  redirectUrl: string
  refreshToken?: string
}

export interface AdmittedOAuthUser {
  userId: string
}

export type OAuthAdmission = AdmittedOAuthUser | OAuthRefusal

export interface NewOAuthAccount {
  userId: string
  provider: OAuthProvider
  providerUserId: string
  email: string
}
