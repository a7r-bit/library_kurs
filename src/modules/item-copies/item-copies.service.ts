import { Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateItemCopyDto, UpdateItemCopyDto } from './dto/item-copy.dto';

@Injectable()
export class ItemCopiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateItemCopyDto) {
    try {
      return await this.prisma.itemCopy.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.itemCopy.findMany({
        skip: query.skip,
        take: query.take,
        include: {
          publication: true,
          libraryPoint: true,
          loans: true,
          compensationCases: true,
        },
        orderBy: { inventoryNumber: 'asc' },
      }),
      this.prisma.itemCopy.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.itemCopy.findUnique({
      where: { id },
      include: {
        publication: true,
        libraryPoint: true,
        loans: true,
        compensationCases: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Item copy with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateItemCopyDto) {
    try {
      return await this.prisma.itemCopy.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.itemCopy.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
