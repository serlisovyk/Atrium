import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { selectAllReferences, selectVisibleReferences } from './text-images.sql'
import type { ReferencedFile, VisibleTextsSearch } from './text-images.types'

@Injectable()
export class TextImagesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async selectReferencedIds(ids: string[]): Promise<string[]> {
    const files = await this.prisma.db.$queryRaw<ReferencedFile[]>(
      selectAllReferences(ids),
    )

    return files.map(({ id }) => id)
  }

  async selectVisibleIds(search: VisibleTextsSearch): Promise<string[]> {
    const files = await this.prisma.db.$queryRaw<ReferencedFile[]>(
      selectVisibleReferences(search),
    )

    return files.map(({ id }) => id)
  }
}
