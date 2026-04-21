import { Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStudyGroupDto, UpdateStudyGroupDto } from './dto/study-group.dto';

@Injectable()
export class StudyGroupsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateStudyGroupDto) {
    try {
      return await this.prisma.studyGroup.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.studyGroup.findMany({
        skip: query.skip,
        take: query.take,
        include: { faculty: true },
        orderBy: [{ courseNumber: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.studyGroup.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.studyGroup.findUnique({
      where: { id },
      include: {
        faculty: true,
        studentProfiles: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Study group with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateStudyGroupDto) {
    try {
      return await this.prisma.studyGroup.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.studyGroup.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
