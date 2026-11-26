import { Module } from '@nestjs/common';
import { RoleRepository } from './role.repository.js';
import { RolesController } from './roles.controller.js';
import { RoleService } from './role.service.js';

@Module({
  controllers: [RolesController],
  providers: [RoleService, RoleRepository],
})
export class RoleModule {}
