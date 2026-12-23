import { Injectable, Logger } from '@nestjs/common'
import { ACCESS_TOKEN_TTL_MS } from '@common/jwt'
import { RedisService } from '@common/redis'
import { toErrorReason } from '@shared/utils'
import { DELETED_USER_KEY_PREFIX } from './deleted-users.constants'

@Injectable()
export class DeletedUsersService {
  private readonly logger = new Logger(DeletedUsersService.name)

  constructor(private readonly redis: RedisService) {}

  async remember(userId: string): Promise<void> {
    try {
      await this.redis.set(
        `${DELETED_USER_KEY_PREFIX}${userId}`,
        1,
        'PX',
        ACCESS_TOKEN_TTL_MS,
        'NX',
      )
    } catch (error) {
      this.logger.error(
        `Redis failed, the access tokens of a deleted user stay valid: ${toErrorReason(error)}`,
      )
    }
  }

  async isKnown(userId: string): Promise<boolean> {
    try {
      const mark = await this.redis.get(`${DELETED_USER_KEY_PREFIX}${userId}`)

      return mark !== null
    } catch (error) {
      this.logger.error(
        `Redis failed, deleted users are not refused: ${toErrorReason(error)}`,
      )

      return false
    }
  }
}
