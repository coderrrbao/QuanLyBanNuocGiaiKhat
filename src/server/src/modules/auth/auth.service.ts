import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import { compare } from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../../../config/environment.js';
import { AuthRepository } from './auth.repository.js';
import type { AdminLoginDto } from './admin-login.dto.js';
import type { PosLoginDto } from './pos-login.dto.js';

@Injectable()
export class AuthService {
  constructor(private readonly authRepository: AuthRepository) {}

  async loginAdmin(input: AdminLoginDto) {
    const user = await this.authRepository.findAdminByIdentifier(input.identifier);
    if (!user || !(await compare(input.pinCode, user.passwordHash))) {
      throw new UnauthorizedException('Tên đăng nhập hoặc PIN không chính xác.');
    }

    const roleCode = user.roleCode.toUpperCase();
    const isAdmin = roleCode === 'ADMIN';
    const isManager = roleCode === 'MANAGER';
    if (!isAdmin && !isManager) {
      throw new UnauthorizedException('Tài khoản không có quyền truy cập trang quản trị.');
    }
    if (isManager && (user.employeeId === null || user.branchId === null)) {
      throw new UnauthorizedException('Tài khoản quản lý phải được gán nhân viên và chi nhánh.');
    }

    if (!env.jwtSecret) {
      throw new ServiceUnavailableException('Chưa cấu hình JWT_SECRET.');
    }

    const admin = {
      userId: user.userId,
      username: user.username,
      displayName: isManager
        ? user.employeeName ?? user.displayName
        : user.employeeId && user.displayName === 'Admin' ? 'Admin' : user.displayName,
      employeeId: user.employeeId,
      employeeCode: user.employeeCode,
      branchId: user.branchId,
      branchName: user.branchName,
      roleCode: isManager ? 'MANAGER' : 'ADMIN',
    };

    return {
      token: jwt.sign(admin, env.jwtSecret, { expiresIn: '8h' }),
      admin,
    };
  }

  async loginPos(input: PosLoginDto, clientAddress: string, requestBranchCode: string) {
    const branchCode = requestBranchCode.trim().toUpperCase();
    if (!branchCode) {
      throw new BadRequestException('Máy POS chưa được cấu hình mã chi nhánh.');
    }

    const clientKey = createHash('sha256').update(clientAddress).digest('hex');
    const attemptAllowed = await this.authRepository.recordPosLoginAttempt(clientKey, 10);
    if (!attemptAllowed) {
      throw new HttpException(
        'Đã vượt quá 10 lần thử đăng nhập trong một phút. Vui lòng thử lại sau.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const candidates = await this.authRepository.findPosEmployees(branchCode);
    const matchedEmployees = (await Promise.all(
      candidates.map(async (candidate) => (
        await compare(input.pinCode, candidate.pinHash) ? candidate : undefined
      )),
    )).filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== undefined);

    if (matchedEmployees.length > 1) {
      throw new ConflictException('Mã PIN đang bị trùng; vui lòng yêu cầu quản lý gán mã PIN duy nhất.');
    }

    const employee = matchedEmployees[0];
    if (!employee) {
      throw new UnauthorizedException('Mã PIN không chính xác.');
    }

    await this.authRepository.clearPosLoginAttempts(clientKey);
    const schedules = await this.authRepository.findAssignedSchedules(employee.employeeId, employee.branchId);
    if (schedules.length === 0) {
      throw new ForbiddenException('Hiện tại bạn không có lịch làm việc hôm nay. Vui lòng liên hệ quản lý.');
    }

    if (!env.jwtSecret) {
      throw new ServiceUnavailableException('Chưa cấu hình JWT_SECRET.');
    }

    const posEmployee = {
      employeeId: employee.employeeId,
      employeeCode: employee.employeeCode,
      employeeName: employee.employeeName,
      branchId: employee.branchId,
      branchCode: employee.branchCode,
      branchName: employee.branchName,
      roleCode: employee.roleCode,
      platform: 'POS',
    };

    return {
      token: jwt.sign(posEmployee, env.jwtSecret, { expiresIn: '8h' }),
      employee: { ...posEmployee, schedules },
    };
  }
}
