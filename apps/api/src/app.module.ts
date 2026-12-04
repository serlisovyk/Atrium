import { Module } from '@nestjs/common'
import { ConfigModule } from '@common/config'
import { PrismaModule } from '@common/prisma'
import { SystemModule } from '@modules/system'

@Module({
  imports: [ConfigModule, PrismaModule, SystemModule],
})
export class AppModule {}
