import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AdminLoginDto } from './admin-login.dto.js';
import { PosLoginDto } from './pos-login.dto.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('admin/login')
  @HttpCode(200)
  login(@Body() body: AdminLoginDto) {
    return this.authService.loginAdmin(body);
  }

  @Post('pos/login')
  @HttpCode(200)
  loginPos(@Body() body: PosLoginDto, @Req() request: Request) {
    return this.authService.loginPos(
      body,
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
      request.get('x-branch-code') ?? '',
    );
  }
}
