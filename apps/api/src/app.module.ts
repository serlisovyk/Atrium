import { Module } from '@nestjs/common'
import { ConfigModule } from '@common/config'
import { PrismaModule } from '@common/prisma'
import { AuthModule } from '@modules/auth'
import { SystemModule } from '@modules/system'
import { UsersModule } from '@modules/users'

@Module({
  imports: [ConfigModule, PrismaModule, SystemModule, UsersModule, AuthModule],
})
export class AppModule {}
