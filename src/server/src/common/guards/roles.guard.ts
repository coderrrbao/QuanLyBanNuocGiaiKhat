import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ROLES_METADATA } from '../decorators/authorize.decorator.js';

type RoleRequest = Request & {
  user?: {
    roleCode?: string;
    role?: { code?: string } | string;
  } | string;
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowedRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_METADATA,
      [context.getHandler(), context.getClass()],
    );

    if (!allowedRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RoleRequest>();
    const user = request.user;
    const roleCode = typeof user === 'object' && user !== null
      ? user.roleCode ?? (typeof user.role === 'string' ? user.role : user.role?.code)
      : undefined;

    if (!roleCode) {
      throw new UnauthorizedException('Cần đăng nhập để tiếp tục.');
    }

    if (!allowedRoles.some((role) => role.toUpperCase() === roleCode.toUpperCase())) {
      throw new ForbiddenException('Bạn không có quyền thực hiện thao tác này.');
    }

    return true;
  }
}
