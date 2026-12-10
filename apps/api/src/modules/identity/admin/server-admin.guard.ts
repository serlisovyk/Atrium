import {
  Injectable,
  NotFoundException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { getCurrentUser, type AuthRequest } from '@modules/identity/auth'
import { UsersService } from '@modules/identity/users'
import { getEnv, type AppEnv } from '@common/config'
import { isServerAdminEmail } from '@shared/utils'
import { ADMIN_NOT_FOUND_MESSAGE } from './admin.constants'

@Injectable()
export class ServerAdminGuard implements CanActivate {
  private readonly adminEmail: string | null

  constructor(
    configService: ConfigService<AppEnv, true>,
    private readonly usersService: UsersService,
  ) {
    this.adminEmail = getEnv(configService, 'auth.adminEmail')
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>()

    const { id } = getCurrentUser(request)

    if (!this.adminEmail) throw new NotFoundException(ADMIN_NOT_FOUND_MESSAGE)

    const user = await this.usersService.findPublicById(id)

    if (!user || !isServerAdminEmail(this.adminEmail, user.email)) {
      throw new NotFoundException(ADMIN_NOT_FOUND_MESSAGE)
    }

    return true
  }
}
