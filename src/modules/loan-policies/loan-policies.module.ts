import { Module } from '@nestjs/common';
import { LoanPoliciesController } from './loan-policies.controller';
import { LoanPoliciesService } from './loan-policies.service';

@Module({
  controllers: [LoanPoliciesController],
  providers: [LoanPoliciesService],
})
export class LoanPoliciesModule {}
