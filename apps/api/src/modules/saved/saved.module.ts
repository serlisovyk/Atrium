import { Module } from '@nestjs/common'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SavedController } from './saved.controller'
import { SavedService } from './saved.service'
import { SavedTargetsRepository } from './saved-targets.repository'
import { SavedRepository } from './saved.repository'

@Module({
  imports: [ProjectAccessModule],
  controllers: [SavedController],
  providers: [SavedRepository, SavedTargetsRepository, SavedService],
  exports: [SavedService],
})
export class SavedModule {}
