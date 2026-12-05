import { Module } from '@nestjs/common'
import { ConfigModule } from '@common/config'
import { PrismaModule } from '@common/prisma'
import { AuthModule } from '@modules/auth'
import { SessionsModule } from '@modules/sessions'
import { SystemModule } from '@modules/system'
import { UsersModule } from '@modules/users'

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    SystemModule,
    UsersModule,
    SessionsModule,
    AuthModule,
  ],
})
export class AppModule {}
