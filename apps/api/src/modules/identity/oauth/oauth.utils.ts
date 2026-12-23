import { timingSafeEqual } from 'node:crypto'
import { ConflictException, UnauthorizedException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { z } from 'zod'
import {
  emailSchema,
  NAME_MAX_LENGTH,
  OAUTH_ERROR_CODE,
  OAUTH_PROVIDER,
  oauthCallbackQuerySchema,
  type OAuthErrorCode,
  type OAuthProvider,
} from '@atrium/shared'
import { getEnv, type AppEnv, type OAuthCredentials } from '@common/config'
import { isUniqueConstraintError } from '@common/prisma'
import { hashToken, toErrorReason } from '@shared/utils'
import { oauthTokenSchema } from './oauth.schema'
import {
  OAUTH_CALLBACK_SUFFIX,
  OAUTH_FAILURE_PATH,
  OAUTH_PATH,
  OAUTH_REQUEST_TIMEOUT_MS,
  OAUTH_TOKEN_HEADERS,
  SPLIT_CHARACTER_PATTERN,
} from './oauth.constants'
import type { OAuthRefusal, OAuthRequest, OAuthTokenExchange } from './oauth.types'
import { OAuthRequestError, OAuthStateError } from './oauth.errors'

export function toEnabledProviders(
  configService: ConfigService<AppEnv, true>,
): Set<OAuthProvider> {
  const providers = new Set<OAuthProvider>()

  if (getEnv(configService, 'oauth.github')) {
    providers.add(OAUTH_PROVIDER.GITHUB)
  }

  if (getEnv(configService, 'oauth.google')) {
    providers.add(OAUTH_PROVIDER.GOOGLE)
  }

  return providers
}

export function toRedirectUri(webUrl: string, provider: OAuthProvider): string {
  return `${webUrl}${OAUTH_PATH}/${provider}${OAUTH_CALLBACK_SUFFIX}`
}

export function toStrategyOptions(
  provider: OAuthProvider,
  credentials: OAuthCredentials,
  webUrl: string,
) {
  const { clientId, clientSecret } = credentials

  return {
    clientID: clientId,
    clientSecret,
    callbackURL: toRedirectUri(webUrl, provider),
    scopeSeparator: ' ',
    pkce: true,
  }
}

export function toOAuthEmail(email: string | null | undefined): string | null {
  const { data } = emailSchema.safeParse(email)

  return data ?? null
}

export function toProfileName(
  name: string | null | undefined,
  fallbackName: string,
): string {
  const trimmedName = name?.trim()

  if (!trimmedName) return fallbackName

  return trimmedName
}

export function toFailureUrl(webUrl: string, errorCode: OAuthErrorCode): string {
  return `${webUrl}${OAUTH_FAILURE_PATH}?error=${errorCode}`
}

export function isCallbackWithoutAnswer({ path, query }: OAuthRequest): boolean {
  if (!path.endsWith(OAUTH_CALLBACK_SUFFIX)) return false

  const { code, error } = oauthCallbackQuerySchema.parse(query)

  return !code && !error
}

export function isSameState(expectedState: string, receivedState: unknown): boolean {
  if (typeof receivedState !== 'string') return false

  const expected = Buffer.from(hashToken(expectedState))

  const received = Buffer.from(hashToken(receivedState))

  return timingSafeEqual(expected, received)
}

export function toRefusal(error: unknown): OAuthRefusal {
  if (error instanceof OAuthStateError) {
    return { errorCode: OAUTH_ERROR_CODE.INVALID_STATE }
  }

  if (error instanceof UnauthorizedException) {
    return { errorCode: OAUTH_ERROR_CODE.DENIED }
  }

  return { errorCode: OAUTH_ERROR_CODE.PROVIDER_UNAVAILABLE }
}

export function toFailureReason(error: unknown): string {
  if (!(error instanceof Error)) return typeof error

  const cause = 'oauthError' in error ? error.oauthError : error

  if (cause instanceof OAuthRequestError) return cause.message

  return error.name
}

async function sendRequest(url: string, init: RequestInit): Promise<Response> {
  const signal = AbortSignal.timeout(OAUTH_REQUEST_TIMEOUT_MS)

  try {
    return await fetch(url, { ...init, signal })
  } catch (error) {
    throw new OAuthRequestError(`${url}: ${toErrorReason(error)}`)
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

export async function requestJson<Schema extends z.ZodType>(
  url: string,
  init: RequestInit,
  schema: Schema,
): Promise<z.output<Schema>> {
  const response = await sendRequest(url, init)

  if (!response.ok) {
    throw new OAuthRequestError(`${url} answered ${response.status}`)
  }

  const body = await readJson(response)

  const { success, data } = schema.safeParse(body)

  if (!success) {
    throw new OAuthRequestError(`${url} answered an unexpected body`)
  }

  return data
}

export function toTokenExchange(
  tokenUrl: string,
  credentials: OAuthCredentials,
): OAuthTokenExchange {
  const { clientId, clientSecret } = credentials

  return (code, params, done) => {
    const body = new URLSearchParams({
      ...params,
      client_id: clientId,
      client_secret: clientSecret,
      code,
    })

    const init = { method: 'POST', headers: OAUTH_TOKEN_HEADERS, body }

    requestJson(tokenUrl, init, oauthTokenSchema).then(
      ({ access_token }) => done(null, access_token, ''),
      (error: unknown) => done(error, '', ''),
    )
  }
}

export function toAccountName(profileName: string): string {
  return profileName
    .slice(0, NAME_MAX_LENGTH)
    .replace(SPLIT_CHARACTER_PATTERN, '')
    .trim()
}

export function isTakenError(error: unknown): boolean {
  return error instanceof ConflictException || isUniqueConstraintError(error)
}
