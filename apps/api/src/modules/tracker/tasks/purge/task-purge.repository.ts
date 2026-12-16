import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'

@Injectable()
export class TaskPurgeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async deleteTrashedBefore(cutoff: Date, limit: number): Promise<number> {
    const due = { deletedAt: { lt: cutoff } }

    const rows = await this.prisma.db.task.findMany({
      where: due,
      select: { id: true },
      orderBy: [{ deletedAt: 'asc' }, { id: 'asc' }],
      take: limit,
    })

    if (rows.length === 0) return 0

    const { count } = await this.prisma.db.task.deleteMany({
      where: { id: { in: rows.map(({ id }) => id) }, ...due },
    })

    return count
  }
}
