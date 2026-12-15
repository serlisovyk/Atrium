import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'

@Injectable()
export class TaskLabelsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async replaceOfTask(taskId: string, labelIds: readonly string[]): Promise<void> {
    await this.prisma.db.taskLabel.deleteMany({ where: { taskId } })

    await this.prisma.db.taskLabel.createMany({
      data: labelIds.map((labelId) => ({ taskId, labelId })),
    })
  }

  countOfLabel(labelId: string): Promise<number> {
    return this.prisma.db.taskLabel.count({ where: { labelId } })
  }
}
