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

    let claims: string | jwt.JwtPayload;
    try {
      claims = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn.');
    }

    if (
      typeof claims === 'object'
      && claims !== null
      && claims.platform === 'POS'
    ) {
      const tokenBranchCode = typeof claims.branchCode === 'string'
        ? claims.branchCode.trim().toUpperCase()
        : '';
      const requestBranchCode = request.get('x-branch-code')?.trim().toUpperCase() ?? '';
      if (!tokenBranchCode || requestBranchCode !== tokenBranchCode) {
        throw new UnauthorizedException(
          'Mã chi nhánh của POS không khớp với phiên đăng nhập. Vui lòng đăng nhập lại.',
        );
      }
    }

    request.user = claims;
    return true;
  }
}
