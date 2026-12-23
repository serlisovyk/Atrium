import { Injectable } from '@nestjs/common'
import { FILE_STATUS } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { lockFile } from './files.sql'
import {
  ASSIGNABLE_FILE_SELECT,
  FILE_SELECT,
  READY_WORKSPACE_FILE_SELECT,
} from './files.constants'
import type {
  AssignableFile,
  AssignableLookup,
  FileClaim,
  FileLookup,
  FileRow,
  NewFile,
  ReadyFile,
  ReadyWorkspaceFile,
} from './files.types'

@Injectable()
export class FilesRepository {
  constructor(private readonly prisma: PrismaService) {}

  insert(file: NewFile): Promise<FileRow> {
    return this.prisma.db.file.create({ data: file, select: FILE_SELECT })
  }

  selectOwned(lookup: FileLookup): Promise<FileRow | null> {
    return this.prisma.db.file.findFirst({ where: lookup, select: FILE_SELECT })
  }

  async lock(id: string): Promise<void> {
    await this.prisma.db.$queryRaw(lockFile(id))
  }

  selectAssignable(lookup: AssignableLookup): Promise<AssignableFile | null> {
    return this.prisma.db.file.findFirst({
      where: lookup,
      select: ASSIGNABLE_FILE_SELECT,
    })
  }

  async updateReleasedAt(id: string, releasedAt: Date): Promise<void> {
    await this.prisma.db.file.updateMany({ where: { id }, data: { releasedAt } })
  }

  async updateAttachedAt(id: string, attachedAt: Date): Promise<boolean> {
    const { count } = await this.prisma.db.file.updateMany({
      where: { id, attachedAt: null },
      data: { attachedAt },
    })

    return count > 0
  }

  selectReady(workspaceId: string, ids: string[]): Promise<ReadyWorkspaceFile[]> {
    return this.prisma.db.file.findMany({
      where: { id: { in: ids }, workspaceId, status: FILE_STATUS.READY },
      select: READY_WORKSPACE_FILE_SELECT,
    })
  }

  async updateClaim(claim: FileClaim): Promise<number> {
    const { id, claimedAt, staleBefore } = claim

    const { count } = await this.prisma.db.file.updateMany({
      where: {
        id,
        status: FILE_STATUS.PENDING,
        OR: [{ claimedAt: null }, { claimedAt: { lt: staleBefore } }],
      },
      data: { claimedAt },
    })

    return count
  }

  async updateReleased(id: string, claimedAt: Date): Promise<void> {
    await this.prisma.db.file.updateMany({
      where: { id, claimedAt },
      data: { claimedAt: null },
    })
  }

  async updateReady(file: ReadyFile): Promise<number> {
    const { id, claimedAt, key, mime, size, previewKey } = file

    const { count } = await this.prisma.db.file.updateMany({
      where: { id, claimedAt, status: FILE_STATUS.PENDING },
      data: {
        key,
        mime,
        size,
        previewKey,
        status: FILE_STATUS.READY,
        claimedAt: null,
      },
    })

    return count
  }

  async deleteById(id: string): Promise<void> {
    await this.prisma.db.file.deleteMany({ where: { id } })
  }
}
