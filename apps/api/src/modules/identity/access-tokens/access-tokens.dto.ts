import { createZodDto } from 'nestjs-zod'
import {
  accessTokenParamsSchema,
  accessTokensResponseSchema,
  createAccessTokenRequestSchema,
  createAccessTokenResponseSchema,
  pageQuerySchema,
} from '@atrium/shared'

export class CreateAccessTokenRequestDto extends createZodDto(
  createAccessTokenRequestSchema,
) {}

export class CreateAccessTokenResponseDto extends createZodDto(
  createAccessTokenResponseSchema,
) {}

export class AccessTokenParamsDto extends createZodDto(accessTokenParamsSchema) {}

export class AccessTokensQueryDto extends createZodDto(pageQuerySchema) {}

export class AccessTokensResponseDto extends createZodDto(
  accessTokensResponseSchema,
) {}
