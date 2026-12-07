import { createZodDto } from 'nestjs-zod'
import {
  createProjectRequestSchema,
  projectParamsSchema,
  projectResponseSchema,
  projectsResponseSchema,
} from '@atrium/shared'

export class CreateProjectRequestDto extends createZodDto(
  createProjectRequestSchema,
) {}

export class ProjectParamsDto extends createZodDto(projectParamsSchema) {}

export class ProjectResponseDto extends createZodDto(projectResponseSchema) {}

export class ProjectsResponseDto extends createZodDto(projectsResponseSchema) {}
