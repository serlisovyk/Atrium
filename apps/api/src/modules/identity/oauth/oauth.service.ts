import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  OAUTH_ERROR_CODE,
  type OAuthErrorCode,
  type OAuthProvider,
  type OAuthProvidersResponse,
} from '@atrium/shared'
import { SessionsService } from '@modules/identity/sessions'
import { UsersService } from '@modules/identity/users'
import { getEnv, type AppEnv } from '@common/config'
import { isForeignKeyError, PrismaService } from '@common/prisma'
import { OAuthRepository } from './oauth.repository'
import {
  isTakenError,
  toAccountName,
  toEnabledProviders,
  toFailureUrl,
} from './oauth.utils'
import type {
  OAuthAdmission,
  OAuthCompletion,
  OAuthOutcome,
  OAuthProfile,
  VerifiedOAuthProfile,
} from './oauth.types'

@Injectable()
export class OAuthService {
  private readonly webUrl: string

  private readonly enabledProviders: Set<OAuthProvider>

  constructor(
    private readonly prisma: PrismaService,
    private readonly oauthRepository: OAuthRepository,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    configService: ConfigService<AppEnv, true>,
  ) {
    this.webUrl = getEnv(configService, 'app.webUrl')
    this.enabledProviders = toEnabledProviders(configService)
  }

  listProviders(): OAuthProvidersResponse {
    const items = [...this.enabledProviders]

    return { items }
  }

  async complete(outcome: OAuthOutcome): Promise<OAuthCompletion> {
    if ('errorCode' in outcome) return this.refuse(outcome.errorCode)

    const admission = await this.admit(outcome)

    if ('errorCode' in admission) return this.refuse(admission.errorCode)

    return this.openSession(admission.userId)
  }

  private async admit(profile: OAuthProfile): Promise<OAuthAdmission> {
    const { provider, providerUserId, email, name } = profile

    const linkedUserId = await this.oauthRepository.selectUserId(
      provider,
      providerUserId,
    )

    if (linkedUserId) return this.admitLinked(linkedUserId)

    if (!email) return { errorCode: OAUTH_ERROR_CODE.EMAIL_NOT_VERIFIED }

    try {
      const userId = await this.createAccount({
        provider,
        providerUserId,
        email,
        name,
      })

      return { userId }
    } catch (error) {
      if (!isTakenError(error)) throw error

      return this.admitAfterConflict(provider, providerUserId)
    }
  }

  private async admitLinked(userId: string): Promise<OAuthAdmission> {
    const user = await this.usersService.findPublicById(userId)

    if (!user) return { errorCode: OAUTH_ERROR_CODE.BANNED }

    return { userId }
  }

  private async admitAfterConflict(
    provider: OAuthProvider,
    providerUserId: string,
  ): Promise<OAuthAdmission> {
    const linkedUserId = await this.oauthRepository.selectUserId(
      provider,
      providerUserId,
    )

    if (!linkedUserId) return { errorCode: OAUTH_ERROR_CODE.EMAIL_TAKEN }

    return this.admitLinked(linkedUserId)
  }

  private createAccount(profile: VerifiedOAuthProfile): Promise<string> {
    const { provider, providerUserId, email, name } = profile

    return this.prisma.runTransaction(async () => {
      const user = await this.usersService.create({
        email,
        name: toAccountName(name),
        passwordHash: null,
      })

      await this.oauthRepository.insert({
        userId: user.id,
        provider,
        providerUserId,
        email,
      })

      return user.id
    })
  }

  private async openSession(userId: string): Promise<OAuthCompletion> {
    try {
      const { refreshToken } = await this.sessionsService.open(userId)

      const redirectUrl = `${this.webUrl}/`

      return { redirectUrl, refreshToken }
    } catch (error) {
      if (!isForeignKeyError(error)) throw error

      return this.refuse(OAUTH_ERROR_CODE.INVALID_STATE)
    }
  }

  private refuse(errorCode: OAuthErrorCode): OAuthCompletion {
    return { redirectUrl: toFailureUrl(this.webUrl, errorCode) }
  }
}
