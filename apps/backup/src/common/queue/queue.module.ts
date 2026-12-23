import { BullModule as NestBullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { getQueueConfig } from './queue.config'

@Module({
  imports: [
    NestBullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getQueueConfig,
    }),
  ],
})
export class QueueModule {}
