import { createZodDto } from 'nestjs-zod'
import {
  createProjectRequestSchema,
  deleteProjectRequestSchema,
  projectParamsSchema,
  projectResponseSchema,
  projectsResponseSchema,
  updateProjectRequestSchema,
} from '@atrium/shared'

export class CreateProjectRequestDto extends createZodDto(
  createProjectRequestSchema,
) {}

export class UpdateProjectRequestDto extends createZodDto(
  updateProjectRequestSchema,
) {}

export class DeleteProjectRequestDto extends createZodDto(
  deleteProjectRequestSchema,
) {}

export class ProjectParamsDto extends createZodDto(projectParamsSchema) {}

export class ProjectResponseDto extends createZodDto(projectResponseSchema) {}

export class ProjectsResponseDto extends createZodDto(projectsResponseSchema) {}
