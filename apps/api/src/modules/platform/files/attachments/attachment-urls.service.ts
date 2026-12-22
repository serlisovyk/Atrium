import { Injectable } from '@nestjs/common'
import { FileLinksService } from '../file-links.service'
import { IMAGE_OUTPUT_MIME } from '../files.constants'
import type { LinkableFile } from '../files.types'
import type { AttachmentFile, AttachmentUrls } from './attachment-urls.types'

@Injectable()
export class AttachmentUrlsService {
  constructor(private readonly fileLinksService: FileLinksService) {}

  async findUrls(
    files: readonly AttachmentFile[],
  ): Promise<ReadonlyMap<string, AttachmentUrls>> {
    const links = await this.fileLinksService.createLinks([...files])
    const previewUrls = await this.findPreviewUrls(files)

    const urls = new Map<string, AttachmentUrls>()

    for (const { id, url, expiresAt } of links) {
      const previewUrl = previewUrls.get(id) ?? null

      urls.set(id, { url, previewUrl, expiresAt })
    }

    return urls
  }

  private async findPreviewUrls(
    files: readonly AttachmentFile[],
  ): Promise<ReadonlyMap<string, string>> {
    const previews: LinkableFile[] = []

    for (const file of files) {
      const { previewKey } = file

      if (!previewKey) continue

      previews.push({ ...file, key: previewKey, mime: IMAGE_OUTPUT_MIME })
    }

    const links = await this.fileLinksService.createLinks(previews)

    return new Map(links.map(({ id, url }) => [id, url]))
  }
}
