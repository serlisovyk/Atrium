import { applyDecorators, UseGuards } from '@nestjs/common'
import { ServerAdminGuard } from './server-admin.guard'

export function ServerAdmin() {
  return applyDecorators(UseGuards(ServerAdminGuard))
}
