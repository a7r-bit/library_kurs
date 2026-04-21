import { Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLibraryPointDto, UpdateLibraryPointDto } from './dto/library-point.dto';

@Injectable()
export class LibraryPointsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLibraryPointDto) {
    try {
      return await this.prisma.libraryPoint.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.libraryPoint.findMany({
        skip: query.skip,
        take: query.take,
        orderBy: { name: 'asc' },
      }),
      this.prisma.libraryPoint.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.libraryPoint.findUnique({
      where: { id },
      include: {
        itemCopies: true,
        loans: true,
        readerRegistrations: true,
        interlibraryOrders: true,
        loanPolicies: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Library point with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateLibraryPointDto) {
    try {
      return await this.prisma.libraryPoint.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.libraryPoint.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
