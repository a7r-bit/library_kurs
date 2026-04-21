import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateStudyGroupDto, UpdateStudyGroupDto } from './dto/study-group.dto';
import { StudyGroupsService } from './study-groups.service';

@Controller('study-groups')
export class StudyGroupsController {
  constructor(private readonly studyGroupsService: StudyGroupsService) {}

  @Post()
  create(@Body() dto: CreateStudyGroupDto) {
    return this.studyGroupsService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListQueryDto) {
    return this.studyGroupsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.studyGroupsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateStudyGroupDto) {
    return this.studyGroupsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.studyGroupsService.remove(id);
  }
}
