import { Injectable } from '@nestjs/common'
import { ERROR_CODE } from '@atrium/shared'
import { StorageService, toPreviewKey } from '@common/storage'
import {
  hasPreview,
  isImageMime,
  matchesDeclaredType,
  reencodeImage,
  toPermanentKey,
  toPreviewImage,
} from './files.utils'
import { FILE_SIGNATURE_BYTES, IMAGE_OUTPUT_MIME } from './files.constants'
import type { FileContent, FileRow } from './files.types'

@Injectable()
export class FileContentService {
  constructor(private readonly storageService: StorageService) {}

  async place(file: FileRow): Promise<FileContent> {
    const info = await this.storageService.findObjectInfo(file.key)

    if (!info) return { rejection: ERROR_CODE.FILE_NOT_UPLOADED }

    if (info.size !== file.size) {
      return { rejection: ERROR_CODE.FILE_SIZE_MISMATCH }
    }

    if (isImageMime(file.mime)) return this.placeImage(file)

    return this.placeAsUploaded(file, info.etag)
  }

  private async placeImage(file: FileRow): Promise<FileContent> {
    const object = await this.storageService.readObject(file.key)

    if (!object) return { rejection: ERROR_CODE.FILE_NOT_UPLOADED }

    const head = object.body.subarray(0, FILE_SIGNATURE_BYTES)

    if (!(await matchesDeclaredType(head, file.mime))) {
      return { rejection: ERROR_CODE.FILE_TYPE_MISMATCH }
    }

    const image = await reencodeImage(object.body, file.purpose)

    if (!image) return { rejection: ERROR_CODE.FILE_IMAGE_INVALID }

    const key = toPermanentKey(file)

    await this.storageService.putObject(key, image, IMAGE_OUTPUT_MIME)

    const previewKey = await this.placePreview(file, key, image)

    return { key, mime: IMAGE_OUTPUT_MIME, size: image.length, previewKey }
  }

  private async placePreview(
    file: FileRow,
    key: string,
    image: Uint8Array,
  ): Promise<string | null> {
    if (!hasPreview(file.purpose, file.mime)) return null

    const previewKey = toPreviewKey(key)

    const preview = await toPreviewImage(image)

    await this.storageService.putObject(previewKey, preview, IMAGE_OUTPUT_MIME)

    return previewKey
  }

  private async placeAsUploaded(file: FileRow, etag: string): Promise<FileContent> {
    const head = await this.storageService.readObjectStart(
      file.key,
      FILE_SIGNATURE_BYTES,
      etag,
    )

    if (!head) return { rejection: ERROR_CODE.FILE_NOT_UPLOADED }

    if (!(await matchesDeclaredType(head, file.mime))) {
      return { rejection: ERROR_CODE.FILE_TYPE_MISMATCH }
    }

    const key = toPermanentKey(file)

    const isCopied = await this.storageService.copyObject({
      sourceKey: file.key,
      targetKey: key,
      etag,
      contentType: file.mime,
    })

    if (!isCopied) return { rejection: ERROR_CODE.FILE_NOT_UPLOADED }

    return { key, mime: file.mime, size: file.size, previewKey: null }
  }
}
