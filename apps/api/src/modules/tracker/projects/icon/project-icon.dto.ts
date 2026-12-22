import { createZodDto } from 'nestjs-zod'
import { setIconRequestSchema } from '@atrium/shared'

export class SetProjectIconRequestDto extends createZodDto(setIconRequestSchema) {}
