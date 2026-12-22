import type { FileRecord } from '@atrium/shared'
import { UPLOAD_PROGRESS_MAX } from '../../constants'
import type { UploadFileRequest } from '../../types'
import { uploadService } from '../../upload-service'
import { sendToStorage } from '../send-to-storage'
import { toUploadBody } from '../to-upload-body'

export async function uploadFile(request: UploadFileRequest): Promise<FileRecord> {
  const { target, file, signal, onProgress } = request

  const body = toUploadBody(target, file)

  const started = await uploadService.startUpload({ target, body, signal })

  await sendToStorage({ upload: started.upload, file, signal, onProgress })

  onProgress(UPLOAD_PROGRESS_MAX)

  const confirmed = await uploadService.confirmUpload({
    target,
    fileId: started.file.id,
    signal,
  })

  return confirmed.file
}
