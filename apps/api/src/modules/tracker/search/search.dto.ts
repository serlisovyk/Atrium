import { createZodDto } from 'nestjs-zod'
import { searchQuerySchema, searchResponseSchema } from '@atrium/shared'

export class SearchQueryDto extends createZodDto(searchQuerySchema) {}

export class SearchResponseDto extends createZodDto(searchResponseSchema) {}
