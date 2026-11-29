import { Module } from '@nestjs/common';
import { User } from './user.js';
import { SystemAuditLog } from './system-audit-log.js';
import { UsersController } from './users.controller.js';

@Module({
  controllers: [UsersController],
  providers: [User, SystemAuditLog],
  exports: [User],
})
export class UserModule {}
