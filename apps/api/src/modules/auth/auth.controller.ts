import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import { LoginRequestDto, RegisterRequestDto } from './auth.dto'
import { AuthService } from './auth.service'
import { AuthLoginDocs, AuthRegisterDocs, AuthTagDocs } from './auth.swagger'

@AuthTagDocs()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @AuthRegisterDocs()
  @Post('register')
  register(@Body() body: RegisterRequestDto) {
    return this.authService.register(body)
  }

  @AuthLoginDocs()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() body: LoginRequestDto) {
    return this.authService.login(body)
  }
}
