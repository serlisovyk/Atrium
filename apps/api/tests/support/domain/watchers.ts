import type { PrismaService } from '@common/prisma'
import type { Session } from '@tests/support/integration/types'

export async function watchRowOf(
  prisma: PrismaService,
  taskId: string,
  { id }: Session,
) {
  return prisma.db.taskWatcher.findUnique({
    where: { taskId_userId: { taskId, userId: id } },
  })
}

export async function watcherIdsOf(prisma: PrismaService, taskId: string) {
  const rows = await prisma.db.taskWatcher.findMany({
    where: { taskId, unwatchedAt: null },
    select: { userId: true },
  })

  return rows.map(({ userId }) => userId).toSorted()
}
