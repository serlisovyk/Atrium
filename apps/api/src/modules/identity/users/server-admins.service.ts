import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { getEnv, type AppEnv } from '@common/config'
import { isServerAdmin } from './users.utils'

@Injectable()
export class ServerAdminsService {
  private readonly adminEmails: string[]

  constructor(configService: ConfigService<AppEnv, true>) {
    this.adminEmails = getEnv(configService, 'auth.adminEmails')
  }

  isServerAdmin(email: string): boolean {
    return isServerAdmin(this.adminEmails, email)
  }
}
