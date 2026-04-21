import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateItemCopyDto, UpdateItemCopyDto } from './dto/item-copy.dto';
import { ItemCopiesService } from './item-copies.service';

@Controller('item-copies')
export class ItemCopiesController {
  constructor(private readonly itemCopiesService: ItemCopiesService) {}

  @Post()
  create(@Body() dto: CreateItemCopyDto) {
    return this.itemCopiesService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.itemCopiesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.itemCopiesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateItemCopyDto) {
    return this.itemCopiesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.itemCopiesService.remove(id);
  }
}
