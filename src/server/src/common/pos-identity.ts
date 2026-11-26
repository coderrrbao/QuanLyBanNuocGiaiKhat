import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { JwtPayload } from 'jsonwebtoken';

type PosClaims = JwtPayload & {
  employeeId?: unknown;
  branchId?: unknown;
  roleCode?: unknown;
};

export type PosIdentity =
  | { employeeId: number | null; branchId: number | null; roleCode: 'ADMIN' }
  | { employeeId: number; branchId: number; roleCode: 'CASHIER' | 'BARISTA' };

export function getPosIdentity(request: Request): PosIdentity {
  const claims = (request as Request & { user?: string | JwtPayload }).user;
  if (!claims || typeof claims !== 'object') {
    throw new UnauthorizedException('Không đọc được thông tin nhân viên từ token.');
  }

  const posClaims = claims as PosClaims;
  if (typeof posClaims.roleCode !== 'string') {
    throw new UnauthorizedException('Token POS thiếu thông tin nhân viên hoặc chi nhánh.');
  }

  const roleCode = posClaims.roleCode.toUpperCase();
  if (roleCode === 'ADMIN') {
    return {
      employeeId: typeof posClaims.employeeId === 'number' ? posClaims.employeeId : null,
      branchId: typeof posClaims.branchId === 'number' ? posClaims.branchId : null,
      roleCode,
    };
  }

  if (
    (roleCode !== 'CASHIER' && roleCode !== 'BARISTA')
    || typeof posClaims.employeeId !== 'number'
    || !Number.isInteger(posClaims.employeeId)
    || typeof posClaims.branchId !== 'number'
    || !Number.isInteger(posClaims.branchId)
  ) {
    throw new UnauthorizedException('Token POS thiếu thông tin nhân viên hoặc chi nhánh.');
  }

  return {
    employeeId: posClaims.employeeId,
    branchId: posClaims.branchId,
    roleCode,
  };
}
