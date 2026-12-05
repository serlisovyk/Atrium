import { createZodDto } from 'nestjs-zod'
import {
  createWorkspaceRequestSchema,
  workspaceResponseSchema,
  workspacesResponseSchema,
} from '@atrium/shared'

export class CreateWorkspaceRequestDto extends createZodDto(
  createWorkspaceRequestSchema,
) {}

export class WorkspaceResponseDto extends createZodDto(workspaceResponseSchema) {}

export class WorkspacesResponseDto extends createZodDto(workspacesResponseSchema) {}
