import { Injectable } from '@nestjs/common'
import { ACTIVE_TASK } from '@modules/tracker/tasks/active'
import { PrismaService } from '@common/prisma'
import type { TaskProjectRef } from './saved.types'

@Injectable()
export class SavedTargetsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveTaskProject(taskId: string): Promise<TaskProjectRef | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, ...ACTIVE_TASK },
      select: { projectId: true },
    })
  }
}
