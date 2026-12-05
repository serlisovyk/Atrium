import { createZodDto } from 'nestjs-zod'
import {
  createWorkspaceRequestSchema,
  deleteWorkspaceRequestSchema,
  updateWorkspaceRequestSchema,
  workspaceResponseSchema,
  workspacesResponseSchema,
} from '@atrium/shared'

export class CreateWorkspaceRequestDto extends createZodDto(
  createWorkspaceRequestSchema,
) {}

export class DeleteWorkspaceRequestDto extends createZodDto(
  deleteWorkspaceRequestSchema,
) {}

export class UpdateWorkspaceRequestDto extends createZodDto(
  updateWorkspaceRequestSchema,
) {}

export class WorkspaceResponseDto extends createZodDto(workspaceResponseSchema) {}

export class WorkspacesResponseDto extends createZodDto(workspacesResponseSchema) {}
