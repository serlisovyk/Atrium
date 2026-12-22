import {
  createAccountFileRequestSchema,
  createWorkspaceFileRequestSchema,
} from '@atrium/shared'
import type { UploadBody, UploadTarget } from '../../types'
import { UploadError } from '../upload-error'

export function toUploadBody(target: UploadTarget, file: File): UploadBody {
  const { name, size, type: mime } = file

  const schema =
    'slug' in target
      ? createWorkspaceFileRequestSchema
      : createAccountFileRequestSchema

  const result = schema.safeParse({ purpose: target.purpose, name, size, mime })

  if (result.success) return result.data

  const { issues } = result.error

  if (issues.some(({ path }) => path[0] === 'mime')) throw new UploadError('type')

  const isTooLarge = issues.some(
    ({ code, path }) => code === 'too_big' && path[0] === 'size',
  )

  if (isTooLarge) throw new UploadError('size')

  throw new UploadError('invalid')
}
