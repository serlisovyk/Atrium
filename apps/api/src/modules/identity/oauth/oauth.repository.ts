import { Injectable } from '@nestjs/common'
import type { OAuthProvider } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import type { NewOAuthAccount } from './oauth.types'

@Injectable()
export class OAuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async selectUserId(
    provider: OAuthProvider,
    providerUserId: string,
  ): Promise<string | null> {
    const account = await this.prisma.db.oauthAccount.findUnique({
      where: { provider_providerUserId: { provider, providerUserId } },
      select: { userId: true },
    })

    return account?.userId ?? null
  }

  async insert(data: NewOAuthAccount): Promise<void> {
    await this.prisma.db.oauthAccount.create({ data, select: { id: true } })
  }
}
