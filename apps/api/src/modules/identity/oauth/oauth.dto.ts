import { createZodDto } from 'nestjs-zod'
import { oauthCallbackQuerySchema } from '@atrium/shared'

export class OAuthCallbackQueryDto extends createZodDto(oauthCallbackQuerySchema) {}
