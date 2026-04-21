import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import {
  CreateCompensationCaseDto,
  UpdateCompensationCaseDto,
} from './dto/compensation-case.dto';
import { CompensationCasesService } from './compensation-cases.service';

@Controller('compensation-cases')
export class CompensationCasesController {
  constructor(private readonly compensationCasesService: CompensationCasesService) {}

  @Post()
  create(@Body() dto: CreateCompensationCaseDto) {
    return this.compensationCasesService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.compensationCasesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.compensationCasesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCompensationCaseDto) {
    return this.compensationCasesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.compensationCasesService.remove(id);
  }
}
