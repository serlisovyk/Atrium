import { createZodDto } from 'nestjs-zod'
import { errorResponseSchema } from '@atrium/shared'

export class ErrorResponseDto extends createZodDto(errorResponseSchema) {}
