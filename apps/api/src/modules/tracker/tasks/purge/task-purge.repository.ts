import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { TRASH_PURGE_ORDER } from './task-purge.constants'

@Injectable()
export class TaskPurgeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async deleteTrashedBefore(cutoff: Date, limit: number): Promise<number> {
    const due = { deletedAt: { lt: cutoff } }

    const rows = await this.prisma.db.task.findMany({
      where: due,
      select: { id: true },
      orderBy: [...TRASH_PURGE_ORDER],
      take: limit,
    })

    if (rows.length === 0) return 0

    const { count } = await this.prisma.db.task.deleteMany({
      where: { id: { in: rows.map(({ id }) => id) }, ...due },
    })

    return count
  }
}
