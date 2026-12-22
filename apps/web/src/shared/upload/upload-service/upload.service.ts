import { createFileUploadResponseSchema, fileResponseSchema } from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'
import type { ConfirmUploadRequest, StartUploadRequest } from '../types'

class UploadService extends BaseService {
  startUpload(request: StartUploadRequest) {
    const { target, body, signal } = request

    const url =
      'slug' in target ? API_ROUTES.workspaceFiles(target.slug) : API_ROUTES.FILES

    return this.post(url, createFileUploadResponseSchema, body, { signal })
  }

  confirmUpload(request: ConfirmUploadRequest) {
    const { target, fileId, signal } = request

    const url =
      'slug' in target
        ? API_ROUTES.workspaceFileConfirm(target.slug, fileId)
        : API_ROUTES.fileConfirm(fileId)

    return this.post(url, fileResponseSchema, undefined, { signal })
  }
}

export const uploadService = new UploadService()
