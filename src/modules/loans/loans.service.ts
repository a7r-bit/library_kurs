import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { LibraryPointType, LoanStatus, ReaderCategory } from '@prisma/client';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLoanDto, UpdateLoanDto } from './dto/loan.dto';

@Injectable()
export class LoansService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLoanDto) {
    this.validateDates(dto.issuedAt ?? new Date(), dto.dueAt, dto.returnedAt);
    await this.validateLoanBusinessRules(dto.readerId, dto.libraryPointId);

    try {
      return await this.prisma.loan.create({
        data: {
          ...dto,
          status: dto.status ?? LoanStatus.ACTIVE,
        },
        include: {
          reader: true,
          itemCopy: true,
          libraryPoint: true,
          fines: true,
          compensationCases: true,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.loan.findMany({
        skip: query.skip,
        take: query.take,
        include: {
          reader: true,
          itemCopy: true,
          libraryPoint: true,
          fines: true,
          compensationCases: true,
        },
        orderBy: { issuedAt: 'desc' },
      }),
      this.prisma.loan.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.loan.findUnique({
      where: { id },
      include: {
        reader: true,
        itemCopy: true,
        libraryPoint: true,
        fines: true,
        compensationCases: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Loan with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateLoanDto) {
    const existing = await this.prisma.loan.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Loan with id "${id}" was not found`);
    }

    this.validateDates(
      dto.issuedAt ?? existing.issuedAt,
      dto.dueAt ?? existing.dueAt,
      dto.returnedAt ?? existing.returnedAt,
    );
    await this.validateLoanBusinessRules(
      dto.readerId ?? existing.readerId,
      dto.libraryPointId ?? existing.libraryPointId,
    );

    try {
      return await this.prisma.loan.update({
        where: { id },
        data: dto,
        include: {
          reader: true,
          itemCopy: true,
          libraryPoint: true,
          fines: true,
          compensationCases: true,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.loan.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private validateDates(issuedAt: Date, dueAt: Date, returnedAt?: Date | null) {
    if (dueAt < issuedAt) {
      throw new BadRequestException('dueAt must be greater than or equal to issuedAt');
    }

    if (returnedAt && returnedAt < issuedAt) {
      throw new BadRequestException('returnedAt must be greater than or equal to issuedAt');
    }
  }

  private async validateLoanBusinessRules(readerId: string, libraryPointId: string) {
    const now = new Date();
    const currentYear = now.getFullYear();

    const [reader, libraryPoint, activeRegistration, activeSuspension] = await Promise.all([
      this.prisma.reader.findUnique({
        where: { id: readerId },
        include: { temporaryProfile: true },
      }),
      this.prisma.libraryPoint.findUnique({ where: { id: libraryPointId } }),
      this.prisma.readerRegistration.findFirst({
        where: {
          readerId,
          libraryPointId,
          year: currentYear,
          isActive: true,
        },
      }),
      this.prisma.suspension.findFirst({
        where: {
          readerId,
          startDate: { lte: now },
          endDate: { gte: now },
        },
      }),
    ]);

    if (!reader) {
      throw new NotFoundException(`Reader with id "${readerId}" was not found`);
    }
    if (!libraryPoint) {
      throw new NotFoundException(`Library point with id "${libraryPointId}" was not found`);
    }
    if (!reader.isActive || reader.leftAt) {
      throw new BadRequestException('Reader is inactive and cannot borrow items');
    }
    if (activeSuspension) {
      throw new BadRequestException('Reader is suspended and cannot borrow items');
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
        'Temporary readers can borrow items only in reading rooms',
      );
    }
  }
}
