import { Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateReaderRegistrationDto,
  UpdateReaderRegistrationDto,
} from './dto/reader-registration.dto';

@Injectable()
export class ReaderRegistrationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReaderRegistrationDto) {
    try {
      return await this.prisma.readerRegistration.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.readerRegistration.findMany({
        skip: query.skip,
        take: query.take,
        include: {
          reader: true,
          libraryPoint: true,
        },
        orderBy: [{ year: 'desc' }, { registeredAt: 'desc' }],
      }),
      this.prisma.readerRegistration.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.readerRegistration.findUnique({
      where: { id },
      include: {
        reader: true,
        libraryPoint: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Reader registration with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateReaderRegistrationDto) {
    try {
      return await this.prisma.readerRegistration.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.readerRegistration.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
