import { Module } from '@nestjs/common';
import { MembershipTier } from './membership-tier.js';
import { MembershipTiersController } from './membership-tiers.controller.js';

@Module({
  controllers: [MembershipTiersController],
  providers: [MembershipTier],
})
export class MembershipTierModule {}
