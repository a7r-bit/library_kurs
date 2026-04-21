import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { LibraryPointType, ReaderCategory } from '@prisma/client';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateInterlibraryOrderDto,
  UpdateInterlibraryOrderDto,
} from './dto/interlibrary-order.dto';

@Injectable()
export class InterlibraryOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateInterlibraryOrderDto) {
    await this.validateOrderBusinessRules(dto.readerId, dto.libraryPointId);
    try {
      return await this.prisma.interlibraryOrder.create({
        data: dto,
        include: {
          reader: true,
          libraryPoint: true,
          publication: true,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.interlibraryOrder.findMany({
        skip: query.skip,
        take: query.take,
        include: {
          reader: true,
          libraryPoint: true,
          publication: true,
        },
        orderBy: { orderedAt: 'desc' },
      }),
      this.prisma.interlibraryOrder.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.interlibraryOrder.findUnique({
      where: { id },
      include: {
        reader: true,
        libraryPoint: true,
        publication: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Interlibrary order with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateInterlibraryOrderDto) {
    const existing = await this.prisma.interlibraryOrder.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Interlibrary order with id "${id}" was not found`);
    }

    await this.validateOrderBusinessRules(
      dto.readerId ?? existing.readerId,
      dto.libraryPointId ?? existing.libraryPointId ?? undefined,
    );

    try {
      return await this.prisma.interlibraryOrder.update({
        where: { id },
        data: dto,
        include: {
          reader: true,
          libraryPoint: true,
          publication: true,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.interlibraryOrder.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private async validateOrderBusinessRules(readerId: string, libraryPointId?: string) {
    const now = new Date();
    const currentYear = now.getFullYear();
    const reader = await this.prisma.reader.findUnique({
      where: { id: readerId },
      include: { temporaryProfile: true },
    });

    if (!reader) {
      throw new NotFoundException(`Reader with id "${readerId}" was not found`);
    }
    if (!reader.isActive || reader.leftAt) {
      throw new BadRequestException('Reader is inactive and cannot create interlibrary orders');
    }

    const activeSuspension = await this.prisma.suspension.findFirst({
      where: {
        readerId,
        startDate: { lte: now },
        endDate: { gte: now },
      },
    });
    if (activeSuspension) {
      throw new BadRequestException('Reader is suspended and cannot create interlibrary orders');
    }

    if (!libraryPointId) {
      return;
    }

    const [libraryPoint, activeRegistration] = await Promise.all([
      this.prisma.libraryPoint.findUnique({ where: { id: libraryPointId } }),
      this.prisma.readerRegistration.findFirst({
        where: {
          readerId,
          libraryPointId,
          year: currentYear,
          isActive: true,
        },
      }),
    ]);

    if (!libraryPoint) {
      throw new NotFoundException(`Library point with id "${libraryPointId}" was not found`);
    }
    if (!activeRegistration) {
      throw new BadRequestException(
        'Reader must have an active registration for the current year at this library point',
      );
    }

    const temporaryCategories: ReaderCategory[] = [
      ReaderCategory.PREPARATORY,
      ReaderCategory.FPK,
      ReaderCategory.INTERN,
      ReaderCategory.APPLICANT,
    ];
    if (
      temporaryCategories.includes(reader.category) &&
      (reader.temporaryProfile?.readingRoomOnly ?? true) &&
      libraryPoint.type !== LibraryPointType.READING_ROOM
    ) {
      throw new BadRequestException(
        'Temporary readers can use only reading rooms for interlibrary service points',
      );
    }
  }
}
