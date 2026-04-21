import { Module } from '@nestjs/common';
import { ReaderRegistrationsController } from './reader-registrations.controller';
import { ReaderRegistrationsService } from './reader-registrations.service';

@Module({
  controllers: [ReaderRegistrationsController],
  providers: [ReaderRegistrationsService],
})
export class ReaderRegistrationsModule {}
