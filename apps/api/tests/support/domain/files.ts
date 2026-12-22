import { createFileUploadResponseSchema } from '@atrium/shared'
import type { ApiCaller } from '@tests/support/http/api-client'

export const HTML_BYTES = Buffer.from(
  '<!DOCTYPE html><html><script></script></html>',
)

export const PDF_BYTES = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n')

export function toDeclaredFile(body: Uint8Array, mime: string) {
  return { purpose: 'attachment', name: 'report', size: body.length, mime }
}

export async function startUpload(caller: ApiCaller, path: string, file: object) {
  const response = await caller.post(path, file)

  return createFileUploadResponseSchema.parse(response.body)
}
