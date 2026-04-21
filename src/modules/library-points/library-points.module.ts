import { Module } from '@nestjs/common';
import { LibraryPointsController } from './library-points.controller';
import { LibraryPointsService } from './library-points.service';

@Module({
  controllers: [LibraryPointsController],
  providers: [LibraryPointsService],
})
export class LibraryPointsModule {}
