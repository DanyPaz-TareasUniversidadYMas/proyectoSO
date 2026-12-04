import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CreateUserDto } from '../users/dto';
import { Auth, GetUser } from './decorators';
import { User } from '../users/entities';
import { ChangeMyPasswordDto, LoginDto, RequestPasswordReset, ResetPasswordDto, VerifyPasswordResetCodeDto } from './dtos';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() createUserDto: CreateUserDto) {
    return this.authService.register(createUserDto);
  }

  @Post('login')
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('forgot-password')
  requestPasswordReset(@Body() requestPasswordReset: RequestPasswordReset) {
    return this.authService.requestPasswordReset(requestPasswordReset);
  }

  @Post('verify-code')
  verifyPasswordResetCode(
    @Body()
    verifyPasswordResetCodeDto: VerifyPasswordResetCodeDto,
  ) {
    return this.authService.verifyPasswordResetCode(verifyPasswordResetCodeDto);
  }

  @Post('reset-password')
  resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }

  @Post('me/change-password')
  @Auth()
  changeMyPassword(
    @GetUser() user: User,
    @Body() changeMyPasswordDto: ChangeMyPasswordDto
  ){
    return this.authService.changeMyPassword(user, changeMyPasswordDto);
  }

}
