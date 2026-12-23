import { createFileUploadResponseSchema, type FilePurpose } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { toWorkspaceKey, type StorageService } from '@common/storage'
import type { ApiCaller } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Team } from '@tests/support/integration/types'

export const HTML_BYTES = Buffer.from(
  '<!DOCTYPE html><html><script></script></html>',
)

export const PDF_BYTES = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n')

export function toDeclaredFile(
  body: Uint8Array,
  mime: string,
  purpose: FilePurpose = 'attachment',
) {
  return { purpose, name: 'report', size: body.length, mime }
}

export async function startUpload(caller: ApiCaller, path: string, file: object) {
  const response = await caller.post(path, file)

  return createFileUploadResponseSchema.parse(response.body)
}

export interface UploadedFile {
  id: string
  temporaryKey: string
  key: string
}

interface FileToUpload {
  body: Buffer
  mime: string
  name?: string
  purpose?: FilePurpose
}

export async function uploadFile(
  caller: ApiCaller,
  team: Pick<Team, 'id' | 'slug'>,
  file: FileToUpload,
): Promise<UploadedFile> {
  const { body, mime, name, purpose } = file

  const routes = API_ROUTES.workspace(team.slug)

  const declared = toDeclaredFile(body, mime, purpose)

  const started = await startUpload(caller, routes.files, {
    ...declared,
    name: name ?? declared.name,
  })

  const form = new FormData()

  for (const [field, value] of Object.entries(started.upload.fields)) {
    form.append(field, value)
  }

  form.append('file', new Blob([new Uint8Array(body)]), 'file')

  await fetch(started.upload.url, { method: 'POST', body: form })
  await caller.post(routes.fileConfirm(started.file.id))

  const temporaryKey = started.upload.fields.key ?? ''

  return {
    id: started.file.id,
    temporaryKey,
    key: toWorkspaceKey(team.id, temporaryKey),
  }
}

export async function removeUploaded(
  storage: StorageService,
  prisma: PrismaService,
  files: UploadedFile[],
) {
  const keys = files.flatMap(({ temporaryKey, key }) => [temporaryKey, key])

  await storage.removeObjects(keys)
  await prisma.db.file.deleteMany({
    where: { id: { in: files.map(({ id }) => id) } },
  })
}
