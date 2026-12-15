import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'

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
}
