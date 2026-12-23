import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  FILE_PURPOSE,
  FILE_STATUS,
  type CreateAccountFileRequest,
  type CreateFileUploadResponse,
  type CreateWorkspaceFileRequest,
  type FilePurpose,
  type FileResponse,
} from '@atrium/shared'
import {
  isWorkspaceEditor,
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { StorageService, toTemporaryKey } from '@common/storage'
import { FileContentService } from './file-content.service'
import { FilesRepository } from './files.repository'
import { toFileRecord, toObjectKeys } from './files.utils'
import {
  FILE_CONFIRMATION_LEASE_MS,
  FILE_CONFIRMATION_RUNNING_MESSAGE,
  FILE_NOT_FOUND_MESSAGE,
  FILE_PENDING_TTL_MS,
  FILE_REJECTION_MESSAGE,
  FILE_UPLOAD_EXPIRES_SECONDS,
  TEMPORARY_OBJECT_LEFT_MESSAGE,
} from './files.constants'
import type { FileLookup, FileOwner, FileRejection, FileRow } from './files.types'

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name)

  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly fileContentService: FileContentService,
    private readonly storageService: StorageService,
  ) {}

  createForAccount(
    userId: string,
    body: CreateAccountFileRequest,
  ): Promise<CreateFileUploadResponse> {
    return this.create({ uploadedById: userId, workspaceId: null }, body)
  }

  async createForWorkspace(
    context: WorkspaceContext,
    userId: string,
    body: CreateWorkspaceFileRequest,
  ): Promise<CreateFileUploadResponse> {
    this.assertMayUpload(context, body.purpose)

    const owner = { uploadedById: userId, workspaceId: context.workspace.id }

    return this.create(owner, body)
  }

  async confirmForAccount(userId: string, id: string): Promise<FileResponse> {
    const file = await this.findOwned({
      id,
      uploadedById: userId,
      workspaceId: null,
    })

    return this.confirm(file)
  }

  async confirmForWorkspace(
    context: WorkspaceContext,
    userId: string,
    id: string,
  ): Promise<FileResponse> {
    const file = await this.findOwned({
      id,
      uploadedById: userId,
      workspaceId: context.workspace.id,
    })

    this.assertMayUpload(context, file.purpose)

    return this.confirm(file)
  }

  private assertMayUpload(context: WorkspaceContext, purpose: FilePurpose): void {
    const isForEveryRole =
      purpose === FILE_PURPOSE.ATTACHMENT || purpose === FILE_PURPOSE.TEXT_IMAGE

    if (isForEveryRole) return

    if (!isWorkspaceEditor(context.role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }
  }

  private async create(
    owner: FileOwner,
    body: CreateAccountFileRequest | CreateWorkspaceFileRequest,
  ): Promise<CreateFileUploadResponse> {
    const { purpose, name, mime, size } = body

    const key = toTemporaryKey()

    const file = await this.filesRepository.insert({
      ...owner,
      purpose,
      key,
      name,
      mime,
      size,
    })

    const upload = await this.storageService.signUpload({
      key,
      contentType: mime,
      sizeMax: size,
      expiresInSeconds: FILE_UPLOAD_EXPIRES_SECONDS,
    })

    return { file: toFileRecord(file), upload }
  }

  private async findOwned(lookup: FileLookup): Promise<FileRow> {
    const file = await this.filesRepository.selectOwned(lookup)

    if (!file) throw new NotFoundException(FILE_NOT_FOUND_MESSAGE)

    return file
  }

  private async confirm(file: FileRow): Promise<FileResponse> {
    if (file.status === FILE_STATUS.READY) return { file: toFileRecord(file) }

    const claimedAt = new Date()

    if (claimedAt.getTime() - file.createdAt.getTime() > FILE_PENDING_TTL_MS) {
      throw new NotFoundException(FILE_NOT_FOUND_MESSAGE)
    }

    const claimed = await this.filesRepository.updateClaim({
      id: file.id,
      claimedAt,
      staleBefore: new Date(claimedAt.getTime() - FILE_CONFIRMATION_LEASE_MS),
    })

    if (claimed === 0) return this.answerTaken(file)

    try {
      return await this.complete(file, claimedAt)
    } catch (error) {
      await this.filesRepository.updateReleased(file.id, claimedAt)

      throw error
    }
  }

  private async complete(file: FileRow, claimedAt: Date): Promise<FileResponse> {
    const content = await this.fileContentService.place(file)

    if ('rejection' in content) return this.reject(file, content.rejection)

    const { key, mime, size, previewKey } = content

    const updated = await this.filesRepository.updateReady({
      id: file.id,
      claimedAt,
      key,
      mime,
      size,
      previewKey,
    })

    if (updated === 0) return this.answerTaken(file)

    await this.removeTemporary(file.key)

    const ready = { ...file, key, mime, size, status: FILE_STATUS.READY }

    return { file: toFileRecord(ready) }
  }

  private async answerTaken(file: FileRow): Promise<FileResponse> {
    const { id, uploadedById, workspaceId } = file

    const current = await this.findOwned({ id, uploadedById, workspaceId })

    if (current.status === FILE_STATUS.READY) {
      return { file: toFileRecord(current) }
    }

    throw new ConflictException({
      message: FILE_CONFIRMATION_RUNNING_MESSAGE,
      code: ERROR_CODE.FILE_CONFIRMATION_RUNNING,
    })
  }

  private async reject(file: FileRow, rejection: FileRejection): Promise<never> {
    if (rejection !== ERROR_CODE.FILE_NOT_UPLOADED) {
      for (const key of toObjectKeys(file)) {
        await this.storageService.removeObject(key)
      }

      await this.filesRepository.deleteById(file.id)
    }

    throw new UnprocessableEntityException({
      message: FILE_REJECTION_MESSAGE[rejection],
      code: rejection,
    })
  }

  private async removeTemporary(key: string): Promise<void> {
    try {
      await this.storageService.removeObject(key)
    } catch (error) {
      this.logger.warn({ error }, TEMPORARY_OBJECT_LEFT_MESSAGE)
    }
  }
}
