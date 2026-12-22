import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import {
  TASK_ATTACHMENT_ORDER,
  TASK_ATTACHMENT_SELECT,
} from './task-attachments.constants'
import type { NewTaskAttachment, TaskAttachmentRow } from './task-attachments.types'

@Injectable()
export class TaskAttachmentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectOfTask(taskId: string): Promise<TaskAttachmentRow[]> {
    return this.prisma.db.taskAttachment.findMany({
      where: { taskId },
      select: TASK_ATTACHMENT_SELECT,
      orderBy: [...TASK_ATTACHMENT_ORDER],
    })
  }

  selectInTask(
    taskId: string,
    attachmentId: string,
  ): Promise<TaskAttachmentRow | null> {
    return this.prisma.db.taskAttachment.findFirst({
      where: { id: attachmentId, taskId },
      select: TASK_ATTACHMENT_SELECT,
    })
  }

  countOfTask(taskId: string): Promise<number> {
    return this.prisma.db.taskAttachment.count({ where: { taskId } })
  }

  async existsOfFile(fileId: string): Promise<boolean> {
    const count = await this.prisma.db.taskAttachment.count({ where: { fileId } })

    return count > 0
  }

  insert(data: NewTaskAttachment): Promise<TaskAttachmentRow> {
    return this.prisma.db.taskAttachment.create({
      data,
      select: TASK_ATTACHMENT_SELECT,
    })
  }

  async deleteById(id: string): Promise<boolean> {
    const { count } = await this.prisma.db.taskAttachment.deleteMany({
      where: { id },
    })

    return count > 0
  }
}
