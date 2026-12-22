import { Module } from '@nestjs/common'
import { FilesRepository } from '../files.repository'
import { FileRemovalModule } from '../removal'
import { FileAssignmentService } from './file-assignment.service'

@Module({
  imports: [FileRemovalModule],
  providers: [FilesRepository, FileAssignmentService],
  exports: [FileAssignmentService],
})
export class FileAssignmentModule {}
