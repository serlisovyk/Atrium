import { createZodDto } from 'nestjs-zod'
import {
  createSprintRequestSchema,
  projectParamsSchema,
  sprintParamsSchema,
  sprintResponseSchema,
  sprintsResponseSchema,
  updateSprintRequestSchema,
} from '@atrium/shared'

export class SprintsParamsDto extends createZodDto(projectParamsSchema) {}

export class SprintParamsDto extends createZodDto(sprintParamsSchema) {}

export class CreateSprintRequestDto extends createZodDto(
  createSprintRequestSchema,
) {}

export class UpdateSprintRequestDto extends createZodDto(
  updateSprintRequestSchema,
) {}

export class SprintResponseDto extends createZodDto(sprintResponseSchema) {}

export class SprintsResponseDto extends createZodDto(sprintsResponseSchema) {}
