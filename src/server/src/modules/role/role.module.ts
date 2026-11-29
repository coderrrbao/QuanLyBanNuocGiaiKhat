import { Module } from '@nestjs/common';
import { Role } from './role.js';
import { RolesController } from './roles.controller.js';

@Module({
  controllers: [RolesController],
  providers: [Role],
})
export class RoleModule {}
