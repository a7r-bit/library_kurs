import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSuspensionDto, UpdateSuspensionDto } from './dto/suspension.dto';

@Injectable()
export class SuspensionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSuspensionDto) {
    this.validateDates(dto.startDate, dto.endDate);
    try {
      return await this.prisma.suspension.create({
        data: dto,
        include: { reader: true },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.suspension.findMany({
        skip: query.skip,
        take: query.take,
        include: { reader: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.suspension.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.suspension.findUnique({
      where: { id },
      include: { reader: true },
    });
    if (!item) {
      throw new NotFoundException(`Suspension with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateSuspensionDto) {
    const existing = await this.prisma.suspension.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Suspension with id "${id}" was not found`);
    }

    this.validateDates(dto.startDate ?? existing.startDate, dto.endDate ?? existing.endDate);
    try {
      return await this.prisma.suspension.update({
        where: { id },
        data: dto,
        include: { reader: true },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.suspension.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private validateDates(startDate: Date, endDate: Date) {
    if (endDate < startDate) {
      throw new BadRequestException('endDate must be greater than or equal to startDate');
    }

    const durationDays = Math.ceil((endDate.getTime() - startDate.getTime()) / 86_400_000);
    if (durationDays < 30 || durationDays > 183) {
      throw new BadRequestException('Suspension duration must be from 1 to 6 months');
    }
  }
}
