import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import {
  TASK_TEMPLATE_ORDER,
  TASK_TEMPLATE_SELECT,
} from './task-templates.constants'
import type {
  NewTaskTemplate,
  TaskTemplateChanges,
  TaskTemplateRow,
} from './task-templates.types'

@Injectable()
export class TaskTemplatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  countOfProject(projectId: string): Promise<number> {
    return this.prisma.db.taskTemplate.count({ where: { projectId } })
  }

  selectAllInProject(projectId: string): Promise<TaskTemplateRow[]> {
    return this.prisma.db.taskTemplate.findMany({
      where: { projectId },
      select: TASK_TEMPLATE_SELECT,
      orderBy: [...TASK_TEMPLATE_ORDER],
    })
  }

  selectInProject(id: string, projectId: string): Promise<TaskTemplateRow | null> {
    return this.prisma.db.taskTemplate.findFirst({
      where: { id, projectId },
      select: TASK_TEMPLATE_SELECT,
    })
  }

  async existsInProject(id: string, projectId: string): Promise<boolean> {
    const found = await this.prisma.db.taskTemplate.findFirst({
      where: { id, projectId },
      select: { id: true },
    })

    return found !== null
  }

  insert(data: NewTaskTemplate): Promise<TaskTemplateRow> {
    return this.prisma.db.taskTemplate.create({
      data,
      select: TASK_TEMPLATE_SELECT,
    })
  }

  update(
    id: string,
    projectId: string,
    changes: TaskTemplateChanges,
  ): Promise<TaskTemplateRow> {
    return this.prisma.db.taskTemplate.update({
      where: { id, projectId },
      data: changes,
      select: TASK_TEMPLATE_SELECT,
    })
  }

  async deleteInProject(id: string, projectId: string): Promise<boolean> {
    const { count } = await this.prisma.db.taskTemplate.deleteMany({
      where: { id, projectId },
    })

    return count > 0
  }

  async updateOfTemplate(
    templateId: string,
    labelIds: readonly string[],
  ): Promise<void> {
    await this.prisma.db.taskTemplateLabel.deleteMany({ where: { templateId } })

    await this.prisma.db.taskTemplateLabel.createMany({
      data: labelIds.map((labelId) => ({ templateId, labelId })),
    })
  }
}
