import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AdminLoginDto } from './admin-login.dto.js';
import { PosLoginDto } from './pos-login.dto.js';
import { User } from '../user/user.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly user: User) {}

  @Post('admin/login')
  @HttpCode(200)
  login(@Body() body: AdminLoginDto) {
    return this.user.loginAdmin(body);
  }

  @Post('pos/login')
  @HttpCode(200)
  loginPos(@Body() body: PosLoginDto, @Req() request: Request) {
    return this.user.loginPos(
      body,
      request.ip ?? request.socket.remoteAddress ?? 'unknown',
      request.get('x-branch-code') ?? '',
    );
  }
}
