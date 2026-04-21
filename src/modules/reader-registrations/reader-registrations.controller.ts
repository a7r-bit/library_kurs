import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import {
  CreateReaderRegistrationDto,
  UpdateReaderRegistrationDto,
} from './dto/reader-registration.dto';
import { ReaderRegistrationsService } from './reader-registrations.service';

@Controller('reader-registrations')
export class ReaderRegistrationsController {
  constructor(private readonly readerRegistrationsService: ReaderRegistrationsService) {}

  @Post()
  create(@Body() dto: CreateReaderRegistrationDto) {
    return this.readerRegistrationsService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.readerRegistrationsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.readerRegistrationsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateReaderRegistrationDto) {
    return this.readerRegistrationsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.readerRegistrationsService.remove(id);
  }
}
