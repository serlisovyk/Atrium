import { createZodDto } from 'nestjs-zod'
import {
  createAccountFileRequestSchema,
  createFileUploadResponseSchema,
  createWorkspaceFileRequestSchema,
  fileParamsSchema,
  fileResponseSchema,
  workspaceFileParamsSchema,
} from '@atrium/shared'

export class CreateAccountFileRequestDto extends createZodDto(
  createAccountFileRequestSchema,
) {}

export class CreateWorkspaceFileRequestDto extends createZodDto(
  createWorkspaceFileRequestSchema,
) {}

export class FileParamsDto extends createZodDto(fileParamsSchema) {}

export class WorkspaceFileParamsDto extends createZodDto(
  workspaceFileParamsSchema,
) {}

export class FileResponseDto extends createZodDto(fileResponseSchema) {}

export class CreateFileUploadResponseDto extends createZodDto(
  createFileUploadResponseSchema,
) {}
