import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateSuspensionDto, UpdateSuspensionDto } from './dto/suspension.dto';
import { SuspensionsService } from './suspensions.service';

@Controller('suspensions')
export class SuspensionsController {
  constructor(private readonly suspensionsService: SuspensionsService) {}

  @Post()
  create(@Body() dto: CreateSuspensionDto) {
    return this.suspensionsService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.suspensionsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.suspensionsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSuspensionDto) {
    return this.suspensionsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.suspensionsService.remove(id);
  }
}
