import { Injectable } from '@nestjs/common'
import type { McpContext } from '@nestjs/mcp'
import type { UpdateAccountRequest } from '@atrium/shared'
import { getMcpUserId } from '@modules/identity/mcp'
import { AccountService } from './account.service'
import { AccountGetTool, AccountUpdateTool } from './account.tools'

@Injectable()
export class AccountMcp {
  constructor(private readonly accountService: AccountService) {}

  @AccountGetTool()
  getMyAccount(_input: object, context: McpContext) {
    return this.accountService.getAccount(getMcpUserId(context))
  }

  @AccountUpdateTool()
  updateMySettings(changes: UpdateAccountRequest, context: McpContext) {
    return this.accountService.changeAccount(getMcpUserId(context), changes)
  }
}
