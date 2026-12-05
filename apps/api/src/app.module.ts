import { Module } from '@nestjs/common'
import { ConfigModule } from '@common/config'
import { PrismaModule } from '@common/prisma'
import { AuthModule } from '@modules/auth'
import { SystemModule } from '@modules/system'

@Module({
  imports: [ConfigModule, PrismaModule, SystemModule, AuthModule],
})
export class AppModule {}
