import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateReaderDto, UpdateReaderDto } from './dto/reader.dto';
import { ReadersService } from './readers.service';

@Controller('readers')
export class ReadersController {
  constructor(private readonly readersService: ReadersService) {}

  @Post()
  create(@Body() dto: CreateReaderDto) {
    return this.readersService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.readersService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.readersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateReaderDto) {
    Logger.log('update', { id, dto: JSON.stringify(dto, null, 2) });
    return this.readersService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.readersService.remove(id);
  }
}
