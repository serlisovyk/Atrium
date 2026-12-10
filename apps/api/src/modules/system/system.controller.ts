import { Controller, Get } from '@nestjs/common'
import { Public } from '@modules/identity/auth'
import { SystemService } from './system.service'
import { SystemHealthDocs, SystemHelloDocs, SystemTagDocs } from './system.swagger'

@SystemTagDocs()
@Public()
@Controller()
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  @SystemHelloDocs()
  @Get()
  hello() {
    return this.systemService.hello()
  }

  @SystemHealthDocs()
  @Get('health')
  health() {
    return this.systemService.health()
  }
}
