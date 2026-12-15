import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY, MS_PER_MINUTE } from '@shared/constants'
import { allowAuditUpdates, updateShiftedColumn } from './demo-dates.sql'
import { DEMO_SHIFT_TARGETS } from './demo-dates.constants'
import type { DemoWindow } from './demo.types'

export class DemoDatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async shiftInviteBack(id: string, days: number): Promise<void> {
    const shift = days * MS_PER_DAY

    const invite = await this.prisma.db.invite.findUniqueOrThrow({
      where: { id },
      select: { createdAt: true, expiresAt: true },
    })

    await this.prisma.db.invite.update({
      where: { id },
      data: {
        createdAt: new Date(invite.createdAt.getTime() - shift),
        expiresAt: new Date(invite.expiresAt.getTime() - shift),
      },
    })
  }

  async shiftWindowsToPast(
    workspaceIds: readonly string[],
    windows: readonly DemoWindow[],
  ): Promise<void> {
    if (workspaceIds.length === 0 || windows.length === 0) return

    const statements = DEMO_SHIFT_TARGETS.flatMap((target) =>
      target.columns.map((column) =>
        updateShiftedColumn(target, column, workspaceIds, windows),
      ),
    )

    await this.prisma.runTransaction(async () => {
      await this.prisma.db.$executeRaw(allowAuditUpdates())

      for (const statement of statements) {
        await this.prisma.db.$executeRaw(statement)
      }
    })
  }

  async shiftTimerBack(userId: string, minutes: number): Promise<void> {
    const timer = await this.prisma.db.taskTimer.findUniqueOrThrow({
      where: { userId },
      select: { startedAt: true },
    })

    await this.prisma.db.taskTimer.update({
      where: { userId },
      data: {
        startedAt: new Date(timer.startedAt.getTime() - minutes * MS_PER_MINUTE),
      },
    })
  }
}
