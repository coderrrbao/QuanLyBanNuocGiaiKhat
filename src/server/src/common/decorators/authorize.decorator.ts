import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

export const ROLES_METADATA = 'allowedRoles';

export const Roles = (...roles: string[]) => SetMetadata(ROLES_METADATA, roles);

export function Authorize(...roles: string[]) {
  return applyDecorators(
    UseGuards(AuthGuard, RolesGuard),
    Roles(...roles),
  );
}
