import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_COMMENT_SELECT } from './task-comments.constants'

export type TaskCommentRow = Prisma.TaskCommentGetPayload<
  SelectQuery<typeof TASK_COMMENT_SELECT>
>
