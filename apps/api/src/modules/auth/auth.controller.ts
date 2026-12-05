import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common'
import { LoginRequestDto, RegisterRequestDto } from './auth.dto'
import { AuthService } from './auth.service'
import {
  AuthLoginDocs,
  AuthMeDocs,
  AuthRegisterDocs,
  AuthTagDocs,
} from './auth.swagger'
import type { AuthUser } from './auth.types'
import { CurrentUser } from './current-user.decorator'
import { Public } from './public.decorator'

@AuthTagDocs()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @AuthRegisterDocs()
  @Public()
  @Post('register')
  register(@Body() body: RegisterRequestDto) {
    return this.authService.register(body)
  }

  @AuthLoginDocs()
  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() body: LoginRequestDto) {
    return this.authService.login(body)
  }

  @AuthMeDocs()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user)
  }
}
