import type { TaskTemplate } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_TEMPLATE_SELECT } from './task-templates.constants'

export type TaskTemplateRow = Prisma.TaskTemplateGetPayload<
  SelectQuery<typeof TASK_TEMPLATE_SELECT>
>

export type NewTaskTemplate = Prisma.TaskTemplateUncheckedCreateInput

export type TaskTemplateChanges = Prisma.TaskTemplateUncheckedUpdateInput

export interface TaskTemplateChangedPayload {
  projectId: string
  template: TaskTemplate
}

export interface TaskTemplateDeletedPayload {
  projectId: string
  templateId: string
}
