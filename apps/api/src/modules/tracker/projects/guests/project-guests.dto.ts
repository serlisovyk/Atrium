import { createZodDto } from 'nestjs-zod'
import {
  addProjectGuestRequestSchema,
  projectGuestParamsSchema,
  projectGuestResponseSchema,
  projectGuestsResponseSchema,
} from '@atrium/shared'

export class AddProjectGuestRequestDto extends createZodDto(
  addProjectGuestRequestSchema,
) {}

export class ProjectGuestParamsDto extends createZodDto(projectGuestParamsSchema) {}

export class ProjectGuestResponseDto extends createZodDto(
  projectGuestResponseSchema,
) {}

export class ProjectGuestsResponseDto extends createZodDto(
  projectGuestsResponseSchema,
) {}
