import { BadRequestException } from '@nestjs/common';
import type { Request } from 'express';
import type { JwtPayload } from 'jsonwebtoken';

export type AuthenticatedRequest = Request & { user?: string | JwtPayload };

type AdminTokenClaims = JwtPayload & {
  employeeId?: number | null;
  displayName?: string;
  branchId?: number | null;
  roleCode?: string;
};

export type AdminIdentity = {
  employeeId: number | null;
  employeeName: string | null;
  branchId: number | null;
  roleCode: 'ADMIN';
} | {
  employeeId: number | null;
  employeeName: string | null;
  branchId: number;
  roleCode: 'MANAGER';
};

export function getAdminIdentity(request: AuthenticatedRequest): AdminIdentity {
  const claims = request.user;
  if (!claims || typeof claims !== 'object') {
    throw new BadRequestException('Không đọc được thông tin người dùng từ token.');
  }

  const adminClaims = claims as AdminTokenClaims;
  const roleCode = adminClaims.roleCode?.toUpperCase();
  if (roleCode !== 'ADMIN' && roleCode !== 'MANAGER') {
    throw new BadRequestException('Vai trò trong token quản trị không hợp lệ.');
  }
  const branchId = typeof adminClaims.branchId === 'number'
    ? adminClaims.branchId
    : null;
  const employeeId = typeof adminClaims.employeeId === 'number'
    ? adminClaims.employeeId
    : null;
  const employeeName = typeof adminClaims.displayName === 'string'
    ? adminClaims.displayName
    : null;
  if (roleCode === 'ADMIN') {
    return { employeeId, employeeName, branchId, roleCode: 'ADMIN' };
  }
  if (branchId === null) {
    throw new BadRequestException('Tài khoản quản lý chưa được gán chi nhánh.');
  }
  return { employeeId, employeeName, branchId, roleCode: 'MANAGER' };
}
