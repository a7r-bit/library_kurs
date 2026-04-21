import { Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFineDto, UpdateFineDto } from './dto/fine.dto';

@Injectable()
export class FinesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateFineDto) {
    try {
      return await this.prisma.fine.create({
        data: dto,
        include: { reader: true, loan: true },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.fine.findMany({
        skip: query.skip,
        take: query.take,
        include: { reader: true, loan: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.fine.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.fine.findUnique({
      where: { id },
      include: { reader: true, loan: true },
    });
    if (!item) {
      throw new NotFoundException(`Fine with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateFineDto) {
    try {
      return await this.prisma.fine.update({
        where: { id },
        data: dto,
        include: { reader: true, loan: true },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.fine.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
