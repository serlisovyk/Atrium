import { Injectable } from '@nestjs/common'
import type { FileLink, FileLinksResponse } from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { StorageService } from '@common/storage'
import { MS_PER_SECOND } from '@shared/constants'
import { FilesRepository } from './files.repository'
import { toContentDisposition, toLinkSignedAt } from './files.utils'
import {
  FILE_LINK_CACHE_CONTROL,
  FILE_LINK_EXPIRES_SECONDS,
} from './files.constants'
import type { LinkableFile } from './files.types'

@Injectable()
export class FileLinksService {
  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly storageService: StorageService,
  ) {}

  async listInWorkspace(
    context: WorkspaceContext,
    ids: string[],
  ): Promise<FileLinksResponse> {
    const files = await this.filesRepository.selectReady(context.workspace.id, ids)

    const links = await this.createLinks(files)

    return { links }
  }

  createLinks(files: LinkableFile[]): Promise<FileLink[]> {
    const signedAt = toLinkSignedAt(new Date())

    const expiresAt = new Date(
      signedAt.getTime() + FILE_LINK_EXPIRES_SECONDS * MS_PER_SECOND,
    ).toISOString()

    return Promise.all(
      files.map(async ({ id, key, name, mime }) => {
        const url = await this.storageService.signDownload({
          key,
          contentType: mime,
          contentDisposition: toContentDisposition(name, mime),
          cacheControl: FILE_LINK_CACHE_CONTROL,
          signedAt,
          expiresInSeconds: FILE_LINK_EXPIRES_SECONDS,
        })

        return { id, url, expiresAt }
      }),
    )
  }
}
