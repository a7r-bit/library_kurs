import { Module } from '@nestjs/common';
import { ItemCopiesController } from './item-copies.controller';
import { ItemCopiesService } from './item-copies.service';

@Module({
  controllers: [ItemCopiesController],
  providers: [ItemCopiesService],
})
export class ItemCopiesModule {}
