import { createZodDto } from 'nestjs-zod'
import {
  createWorkspaceRequestSchema,
  deleteWorkspaceRequestSchema,
  setIconRequestSchema,
  transferWorkspaceRequestSchema,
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

export class SetWorkspaceIconRequestDto extends createZodDto(setIconRequestSchema) {}

export class TransferWorkspaceRequestDto extends createZodDto(
  transferWorkspaceRequestSchema,
) {}

export class UpdateWorkspaceRequestDto extends createZodDto(
  updateWorkspaceRequestSchema,
) {}

export class WorkspaceResponseDto extends createZodDto(workspaceResponseSchema) {}

export class WorkspacesResponseDto extends createZodDto(workspacesResponseSchema) {}
