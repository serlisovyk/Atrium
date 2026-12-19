import {
  Injectable,
  NotFoundException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { getCurrentUser, type AuthRequest } from '@modules/identity/auth'
import { ServerAdminsService, UsersService } from '@modules/identity/users'
import { ADMIN_NOT_FOUND_MESSAGE } from './admin.constants'

@Injectable()
export class ServerAdminGuard implements CanActivate {
  constructor(
    private readonly usersService: UsersService,
    private readonly serverAdminsService: ServerAdminsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>()

    const { id } = getCurrentUser(request)

    const user = await this.usersService.findPublicById(id)

    if (!user || !this.serverAdminsService.isServerAdmin(user.email)) {
      throw new NotFoundException(ADMIN_NOT_FOUND_MESSAGE)
    }

    return true
  }
}
