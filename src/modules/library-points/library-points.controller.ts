import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateLibraryPointDto, UpdateLibraryPointDto } from './dto/library-point.dto';
import { LibraryPointsService } from './library-points.service';

@Controller('library-points')
export class LibraryPointsController {
  constructor(private readonly libraryPointsService: LibraryPointsService) {}

  @Post()
  create(@Body() dto: CreateLibraryPointDto) {
    return this.libraryPointsService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.libraryPointsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.libraryPointsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateLibraryPointDto) {
    return this.libraryPointsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.libraryPointsService.remove(id);
  }
}
