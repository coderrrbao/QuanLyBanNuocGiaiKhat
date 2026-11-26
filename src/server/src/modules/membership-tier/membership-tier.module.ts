import { Module } from '@nestjs/common';
import { MembershipTierRepository } from './membership-tier.repository.js';
import { MembershipTiersController } from './membership-tiers.controller.js';
import { MembershipTierService } from './membership-tier.service.js';

@Module({
  controllers: [MembershipTiersController],
  providers: [MembershipTierService, MembershipTierRepository],
})
export class MembershipTierModule {}
