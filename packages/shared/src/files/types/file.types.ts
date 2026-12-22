import type { z } from 'zod'
import type {
  createAccountFileRequestSchema,
  createFileUploadResponseSchema,
  createWorkspaceFileRequestSchema,
  fileLinkSchema,
  fileLinksRequestSchema,
  fileLinksResponseSchema,
  filePurposeSchema,
  fileResponseSchema,
  fileSchema,
} from '../schemas'

export type FilePurpose = z.infer<typeof filePurposeSchema>

export interface DeclaredFile {
  purpose: FilePurpose
  size: number
  mime: string
}

export type CreateAccountFileRequest = z.infer<typeof createAccountFileRequestSchema>

export type CreateWorkspaceFileRequest = z.infer<
  typeof createWorkspaceFileRequestSchema
>

export type FileRecord = z.infer<typeof fileSchema>

export type FileResponse = z.infer<typeof fileResponseSchema>

export type CreateFileUploadResponse = z.infer<typeof createFileUploadResponseSchema>

export type FileLink = z.infer<typeof fileLinkSchema>

export type FileLinksRequest = z.infer<typeof fileLinksRequestSchema>

export type FileLinksResponse = z.infer<typeof fileLinksResponseSchema>
