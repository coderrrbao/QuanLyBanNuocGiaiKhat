import {
  CanActivate,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
  ExecutionContext,
} from '@nestjs/common';
import jwt from 'jsonwebtoken';
import type { Request } from 'express';
import env from '../../../config/environment.js';

type AuthenticatedRequest = Request & { user?: string | jwt.JwtPayload };

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.get('authorization') ?? '').split(' ', 2);

    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Cần đăng nhập để tiếp tục.');
    }

    if (!env.jwtSecret) {
      throw new ServiceUnavailableException('Chưa cấu hình JWT_SECRET.');
    }

    try {
      request.user = jwt.verify(token, env.jwtSecret);
      return true;
    } catch {
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn.');
    }
  }
}
