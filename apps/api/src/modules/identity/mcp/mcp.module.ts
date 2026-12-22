import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { APP_INTERCEPTOR } from '@nestjs/core'
import { McpModule as NestMcpModule } from '@nestjs/mcp'
import { ApiExcludeController } from '@nestjs/swagger'
import {
  AccessTokensModule,
  AccessTokensService,
} from '@modules/identity/access-tokens'
import { Public } from '@modules/identity/auth'
import { getMcpConfig } from './mcp.config'
import { McpAvatarUrlsInterceptor } from './mcp-avatar-urls.interceptor'

const McpServerModule = NestMcpModule.forRootAsync({
  imports: [AccessTokensModule],
  inject: [ConfigService, AccessTokensService],
  decorators: [Public(), ApiExcludeController()],
  useFactory: getMcpConfig,
})

@Module({
  imports: [McpServerModule],
  providers: [{ provide: APP_INTERCEPTOR, useClass: McpAvatarUrlsInterceptor }],
})
export class McpModule {}
