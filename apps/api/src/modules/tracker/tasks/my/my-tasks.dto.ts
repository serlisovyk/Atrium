import { createZodDto } from 'nestjs-zod'
import { myTasksResponseSchema } from '@atrium/shared'

export class MyTasksResponseDto extends createZodDto(myTasksResponseSchema) {}
