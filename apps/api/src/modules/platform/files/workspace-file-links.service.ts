import { Injectable } from '@nestjs/common'
import { FILE_PURPOSE, WORKSPACE_ROLE, type FileLinksResponse } from '@atrium/shared'
import { TextImagesService } from '@modules/tracker/text-images'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { FileLinksService } from './file-links.service'
import { FilesRepository } from './files.repository'
import type { ReadyWorkspaceFile } from './files.types'

@Injectable()
export class WorkspaceFileLinksService {
  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly fileLinksService: FileLinksService,
    private readonly textImagesService: TextImagesService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    ids: string[],
  ): Promise<FileLinksResponse> {
    const files = await this.findReadable(context, userId, ids)

    const links = await this.fileLinksService.createLinks(files)

    return { links }
  }

  private async findReadable(
    context: WorkspaceContext,
    userId: string,
    ids: string[],
  ): Promise<ReadyWorkspaceFile[]> {
    const files = await this.filesRepository.selectReady(context.workspace.id, ids)

    if (context.role !== WORKSPACE_ROLE.GUEST) return files

    return this.keepGuestPictures(context, userId, files)
  }

  private async keepGuestPictures(
    context: WorkspaceContext,
    userId: string,
    files: ReadyWorkspaceFile[],
  ): Promise<ReadyWorkspaceFile[]> {
    const pictures = files.filter(
      ({ purpose }) => purpose === FILE_PURPOSE.TEXT_IMAGE,
    )

    const otherIds = pictures
      .filter(({ uploadedById }) => uploadedById !== userId)
      .map(({ id }) => id)

    const writtenIds = new Set(
      await this.textImagesService.findVisibleIds(context, userId, otherIds),
    )

    return pictures.filter(
      ({ id, uploadedById }) => uploadedById === userId || writtenIds.has(id),
    )
  }
}
