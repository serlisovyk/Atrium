import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { FileAssignmentModule } from '@modules/platform/files/assignment'
import { AttachmentUrlsModule } from '@modules/platform/files/attachments'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TasksModule } from '../tasks.module'
import { TaskHistoryModule } from '../history'
import { TaskAttachmentsController } from './task-attachments.controller'
import { TaskAttachmentsService } from './task-attachments.service'
import { TaskAttachmentsRepository } from './task-attachments.repository'

@Module({
  imports: [
    UsersModule,
    ProjectAccessModule,
    TasksModule,
    TaskHistoryModule,
    FileAssignmentModule,
    AttachmentUrlsModule,
  ],
  controllers: [TaskAttachmentsController],
  providers: [TaskAttachmentsRepository, TaskAttachmentsService],
})
export class TaskAttachmentsModule {}
