import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateFineDto, UpdateFineDto } from './dto/fine.dto';
import { FinesService } from './fines.service';

@Controller('fines')
export class FinesController {
  constructor(private readonly finesService: FinesService) {}

  @Post()
  create(@Body() dto: CreateFineDto) {
    return this.finesService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.finesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.finesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateFineDto) {
    return this.finesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.finesService.remove(id);
  }
}
