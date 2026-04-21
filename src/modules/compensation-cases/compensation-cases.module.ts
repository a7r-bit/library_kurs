import { Module } from '@nestjs/common';
import { CompensationCasesController } from './compensation-cases.controller';
import { CompensationCasesService } from './compensation-cases.service';

@Module({
  controllers: [CompensationCasesController],
  providers: [CompensationCasesService],
})
export class CompensationCasesModule {}
