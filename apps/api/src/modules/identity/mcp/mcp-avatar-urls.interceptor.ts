import {
  Injectable,
  type CallHandler,
  type ContextType,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common'
import type { McpContextType } from '@nestjs/mcp'
import { map, type Observable } from 'rxjs'
import { withoutAvatarUrls } from './mcp.utils'
import { MCP_CONTEXT_KIND } from './mcp.constants'

@Injectable()
export class McpAvatarUrlsInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const isToolCall =
      context.getType<ContextType | McpContextType>() === MCP_CONTEXT_KIND

    if (!isToolCall) return next.handle()

    return next.handle().pipe(map(withoutAvatarUrls))
  }
}
