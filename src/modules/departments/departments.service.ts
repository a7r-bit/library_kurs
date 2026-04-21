import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { ListResponse } from '../../common/types/list-response';
import { CreateDepartmentDto, UpdateDepartmentDto } from './dto/department.dto';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDepartmentDto) {
    try {
      return await this.prisma.department.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.department.findMany({
        skip: query.skip,
        take: query.take,
        include: { faculty: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.department.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.department.findUnique({
      where: { id },
      include: {
        faculty: true,
        teacherProfiles: true,
        staffProfiles: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Department with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateDepartmentDto) {
    try {
      return await this.prisma.department.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.department.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
