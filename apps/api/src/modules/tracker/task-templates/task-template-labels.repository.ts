import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'

@Injectable()
export class TaskTemplateLabelsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async replaceOfTemplate(
    templateId: string,
    labelIds: readonly string[],
  ): Promise<void> {
    await this.prisma.db.taskTemplateLabel.deleteMany({ where: { templateId } })

    await this.prisma.db.taskTemplateLabel.createMany({
      data: labelIds.map((labelId) => ({ templateId, labelId })),
    })
  }
}
