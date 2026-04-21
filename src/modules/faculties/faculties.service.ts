import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { ListResponse } from '../../common/types/list-response';
import { CreateFacultyDto, UpdateFacultyDto } from './dto/faculty.dto';

@Injectable()
export class FacultiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateFacultyDto) {
    try {
      return await this.prisma.faculty.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(
    query: ListQueryDto,
  ): Promise<
    ListResponse<
      Awaited<ReturnType<PrismaService['faculty']['findMany']>>[number]
    >
  > {
    const [items, total] = await Promise.all([
      this.prisma.faculty.findMany({
        skip: query.skip,
        take: query.take,
        orderBy: { name: 'asc' },
      }),
      this.prisma.faculty.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.faculty.findUnique({
      where: { id },
      include: {
        departments: true,
        studyGroups: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Faculty with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateFacultyDto) {
    try {
      return await this.prisma.faculty.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.faculty.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
