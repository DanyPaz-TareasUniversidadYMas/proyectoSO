import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { handleError } from '../common/helpers';
import { UsersService } from '../users/users.service';
import { CreateUserDto } from '../users/dto';
import { ChangeMyPasswordDto, LoginDto, RequestPasswordReset, ResetPasswordDto, VerifyPasswordResetCodeDto } from './dtos';
import { BcryptAdapter } from '../common/config';
import { JwtService } from '@nestjs/jwt';
import { User } from '../users/entities';
import { JwtPayload } from './interfaces';
import { VerificationCodeService } from '../verification-code/verification-code.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UsersService,
    private readonly jwtService: JwtService,
    private readonly verificationCodeService: VerificationCodeService,
  ) {}

  private async validateNewPassword(
    newPassword: string,
    confirmPassword: string,
    currentPassword: string,
  ): Promise<void> {
    if (newPassword !== confirmPassword) {
      throw new BadRequestException(
        'New password and confirmation do not match',
      );
    }

    const isSamePassword = await BcryptAdapter.compare(
      newPassword,
      currentPassword,
    );

    if (isSamePassword) {
      throw new BadRequestException(
        'The new password must be different from the current password',
      );
    }
  }

  async register(createUserDto: CreateUserDto) {
    try {
      const user = await this.userService.create(createUserDto);

      const jwtPayload: JwtPayload = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };

      const token = this.jwtService.sign(jwtPayload);

      return {
        user,
        token,
      };
    } catch (error) {
      handleError(error);
    }
  }

  async login(loginDto: LoginDto) {
    try {
      const { email } = loginDto;

      const { password, ...properties } =
        await this.userService.findByEmail(email);

      if (!BcryptAdapter.compare(loginDto.password, password))
        throw new UnauthorizedException(
          'Invalid credentials. Please check your login information.',
        );

      const jwtPayload: JwtPayload = {
        id: properties.id,
        email: properties.email,
        name: properties.name,
        role: properties.role,
      };
      const token = this.jwtService.sign(jwtPayload);

      return {
        user: properties,
        token,
      };
    } catch (error) {
      handleError(error);
    }
  }

  async requestPasswordReset(requestPasswordReset: RequestPasswordReset) {
    try {
      const user = await this.userService.findByEmail(requestPasswordReset.email);

      if (!user) throw new NotFoundException('User not found');

      const sendCode =
        await this.verificationCodeService.createNewPasswordReset(
          user.id,
          user.email,
        );
      return sendCode;
    } catch (error) {
      handleError(error);
    }
  }

  async verifyPasswordResetCode(
    verifyPasswordResetCodeDto: VerifyPasswordResetCodeDto,
  ) {
    try {
      const user = await this.userService.findByEmail(
        verifyPasswordResetCodeDto.email,
      );

      if (!user) throw new NotFoundException('User not found');

      const verifiedCode = await this.verificationCodeService.verifyCode(
        user.id,
        verifyPasswordResetCodeDto.code,
      );

      const payload = {
        userId: user.id,
      };

      const passwordResetToken = this.jwtService.sign({
        payload,
      }, {
        expiresIn: '10m'
      });

      return {
        code: verifiedCode,
        passwordResetToken,
      };
    } catch (error) {
      handleError(error);
    }
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto) {
    try {

      const payload = this.jwtService.verify(
        resetPasswordDto.passwordResetToken
      )


      if (!payload)
        throw new UnauthorizedException(
          'Invalid or expired password reset token',
        );

      const user = await this.userService.findByEmail(
        resetPasswordDto.email,
      );

      const { newPassword, confirmPassword } = resetPasswordDto;

      await this.validateNewPassword(
        newPassword,
        confirmPassword,
        user.password,
      );

      const hashedPassword = BcryptAdapter.hash(newPassword);

      await this.userService.updatePassword(user.id, hashedPassword);

      return await this.userService.findOne(user.id);
    } catch (error) {
      handleError(error);
    }
  }

  changeMyPassword(user: User, changeMyPasswordDto: ChangeMyPasswordDto) {
    try {
      const { currentPassword, newPassword, confirmPassword } =
        changeMyPasswordDto;

      if (newPassword !== confirmPassword)
        throw new BadRequestException(
          'The new password and confirmation password do not match',
        );

      if (!BcryptAdapter.compare(currentPassword, user.password))
        throw new UnauthorizedException('Current password is incorrect');

      return this.userService.changePassword(user.email, newPassword);
    } catch (error) {
      handleError(error);
    }
  }
}
