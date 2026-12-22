import { z } from 'zod'
import { workspaceParamsSchema } from '@/workspaces/schemas'
import {
  ACCOUNT_FILE_PURPOSES,
  FILE_LINKS_MAX,
  FILE_MIME_MAX_LENGTH,
  FILE_NAME_MAX_LENGTH,
  FILE_NAME_PATTERN,
  FILE_PURPOSE,
  FILE_RULES,
  FILE_STATUS,
  WORKSPACE_FILE_PURPOSES,
} from '../constants'
import type { DeclaredFile } from '../types'

export const filePurposeSchema = z.enum(FILE_PURPOSE)

export const fileStatusSchema = z.enum(FILE_STATUS)

const declaredFileShape = {
  name: z.string().trim().min(1).max(FILE_NAME_MAX_LENGTH).regex(FILE_NAME_PATTERN),
  size: z.int().positive(),
  mime: z.string().max(FILE_MIME_MAX_LENGTH),
}

function checkAgainstPurpose(
  file: DeclaredFile,
  context: z.RefinementCtx<DeclaredFile>,
) {
  const { sizeMax, mimeTypes } = FILE_RULES[file.purpose]

  if (!mimeTypes.some((mime) => mime === file.mime)) {
    context.addIssue({
      code: 'invalid_value',
      values: [...mimeTypes],
      path: ['mime'],
    })
  }

  if (file.size > sizeMax) {
    context.addIssue({
      code: 'too_big',
      origin: 'number',
      maximum: sizeMax,
      path: ['size'],
    })
  }
}

export const createAccountFileRequestSchema = z
  .object({ purpose: z.enum(ACCOUNT_FILE_PURPOSES), ...declaredFileShape })
  .superRefine(checkAgainstPurpose)

export const createWorkspaceFileRequestSchema = z
  .object({ purpose: z.enum(WORKSPACE_FILE_PURPOSES), ...declaredFileShape })
  .superRefine(checkAgainstPurpose)

export const fileParamsSchema = z.object({ id: z.uuid() })

export const workspaceFileParamsSchema = workspaceParamsSchema.extend(
  fileParamsSchema.shape,
)

export const fileSchema = z.object({
  id: z.uuid(),
  purpose: filePurposeSchema,
  name: z.string(),
  mime: z.string(),
  size: z.int(),
  status: fileStatusSchema,
  createdAt: z.iso.datetime(),
})

export const fileResponseSchema = z.object({ file: fileSchema })

export const createFileUploadResponseSchema = z.object({
  file: fileSchema,
  upload: z.object({
    url: z.url(),
    fields: z.record(z.string(), z.string()),
  }),
})

export const fileLinksRequestSchema = z.object({
  ids: z.array(z.uuid()).min(1).max(FILE_LINKS_MAX),
})

export const fileLinkSchema = z.object({
  id: z.uuid(),
  url: z.url(),
  expiresAt: z.iso.datetime(),
})

export const fileLinksResponseSchema = z.object({
  links: z.array(fileLinkSchema),
})

export const setIconRequestSchema = z.object({ fileId: z.uuid() })
