import { Controller, Post, Body, Get, Query, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: { email: string; password?: string; name: string; role: string; phone?: string }) {
    return this.authService.register(body);
  }

  @Post('login')
  async login(@Body() body: { email: string; password?: string }) {
    if (!body.email) {
      throw new UnauthorizedException('Email is required');
    }
    return this.authService.login(body.email, body.password);
  }

  @Get('profile')
  async getProfile(@Query('email') email: string) {
    if (!email) {
      throw new UnauthorizedException('Email is required');
    }
    const profile = await this.authService.getProfileByEmail(email);
    if (!profile) {
      throw new UnauthorizedException('User not found');
    }
    return profile;
  }
}
