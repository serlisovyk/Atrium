import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { McpModule as NestMcpModule } from '@nestjs/mcp'
import { ApiExcludeController } from '@nestjs/swagger'
import {
  AccessTokensModule,
  AccessTokensService,
} from '@modules/identity/access-tokens'
import { Public } from '@modules/identity/auth'
import { getMcpConfig } from './mcp.config'

const McpServerModule = NestMcpModule.forRootAsync({
  imports: [AccessTokensModule],
  inject: [ConfigService, AccessTokensService],
  decorators: [Public(), ApiExcludeController()],
  useFactory: getMcpConfig,
})

@Module({ imports: [McpServerModule] })
export class McpModule {}
