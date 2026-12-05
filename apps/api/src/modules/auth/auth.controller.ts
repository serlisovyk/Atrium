import { Body, Controller, Post } from '@nestjs/common'
import { RegisterRequestDto } from './auth.dto'
import { AuthService } from './auth.service'
import { AuthRegisterDocs, AuthTagDocs } from './auth.swagger'

@AuthTagDocs()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @AuthRegisterDocs()
  @Post('register')
  register(@Body() body: RegisterRequestDto) {
    return this.authService.register(body)
  }
}
