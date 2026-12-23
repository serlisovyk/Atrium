import { createZodDto } from 'nestjs-zod'
import {
  oauthCallbackQuerySchema,
  oauthProvidersResponseSchema,
} from '@atrium/shared'

export class OAuthCallbackQueryDto extends createZodDto(oauthCallbackQuerySchema) {}

export class OAuthProvidersResponseDto extends createZodDto(
  oauthProvidersResponseSchema,
) {}
