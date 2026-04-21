import { Module } from '@nestjs/common';
import { InterlibraryOrdersController } from './interlibrary-orders.controller';
import { InterlibraryOrdersService } from './interlibrary-orders.service';

@Module({
  controllers: [InterlibraryOrdersController],
  providers: [InterlibraryOrdersService],
})
export class InterlibraryOrdersModule {}
