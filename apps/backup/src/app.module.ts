import { Module } from '@nestjs/common'
import { ConfigModule } from '@common/config'
import { LoggerModule } from '@common/logger'
import { QueueModule } from '@common/queue'

@Module({
  imports: [ConfigModule, LoggerModule, QueueModule],
})
export class AppModule {}
