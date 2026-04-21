import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import {
  CreateInterlibraryOrderDto,
  UpdateInterlibraryOrderDto,
} from './dto/interlibrary-order.dto';
import { InterlibraryOrdersService } from './interlibrary-orders.service';

@Controller('interlibrary-orders')
export class InterlibraryOrdersController {
  constructor(private readonly interlibraryOrdersService: InterlibraryOrdersService) {}

  @Post()
  create(@Body() dto: CreateInterlibraryOrderDto) {
    return this.interlibraryOrdersService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.interlibraryOrdersService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.interlibraryOrdersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateInterlibraryOrderDto) {
    return this.interlibraryOrdersService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.interlibraryOrdersService.remove(id);
  }
}
