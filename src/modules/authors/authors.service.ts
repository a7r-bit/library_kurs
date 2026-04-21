import { Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAuthorDto, UpdateAuthorDto } from './dto/author.dto';

@Injectable()
export class AuthorsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAuthorDto) {
    try {
      return await this.prisma.author.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.author.findMany({
        skip: query.skip,
        take: query.take,
        orderBy: { fullName: 'asc' },
      }),
      this.prisma.author.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.author.findUnique({
      where: { id },
      include: {
        publicationAuthors: {
          include: {
            publication: true,
          },
        },
      },
    });
    if (!item) {
      throw new NotFoundException(`Author with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateAuthorDto) {
    try {
      return await this.prisma.author.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.author.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
