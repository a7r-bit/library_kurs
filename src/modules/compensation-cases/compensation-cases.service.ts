import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCompensationCaseDto,
  UpdateCompensationCaseDto,
} from './dto/compensation-case.dto';

@Injectable()
export class CompensationCasesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCompensationCaseDto) {
    await this.validateCompensation(dto.itemCopyId, dto.replacementPublicationId, dto.amount);
    try {
      return await this.prisma.compensationCase.create({
        data: dto,
        include: {
          reader: true,
          loan: true,
          itemCopy: true,
          replacementPublication: true,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.compensationCase.findMany({
        skip: query.skip,
        take: query.take,
        include: {
          reader: true,
          loan: true,
          itemCopy: true,
          replacementPublication: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.compensationCase.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.compensationCase.findUnique({
      where: { id },
      include: {
        reader: true,
        loan: true,
        itemCopy: true,
        replacementPublication: true,
      },
    });
    if (!item) {
      throw new NotFoundException(`Compensation case with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateCompensationCaseDto) {
    const existing = await this.prisma.compensationCase.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Compensation case with id "${id}" was not found`);
    }

    await this.validateCompensation(
      dto.itemCopyId ?? existing.itemCopyId ?? undefined,
      dto.replacementPublicationId ?? existing.replacementPublicationId ?? undefined,
      dto.amount ?? existing.amount,
    );

    try {
      return await this.prisma.compensationCase.update({
        where: { id },
        data: dto,
        include: {
          reader: true,
          loan: true,
          itemCopy: true,
          replacementPublication: true,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.compensationCase.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private async validateCompensation(
    itemCopyId: string | undefined,
    replacementPublicationId: string | undefined,
    amount: number,
  ) {
    if (replacementPublicationId) {
      return;
    }
    if (!itemCopyId) {
      throw new BadRequestException(
        'Either replacementPublicationId or itemCopyId must be provided for compensation',
      );
    }

    const itemCopy = await this.prisma.itemCopy.findUnique({
      where: { id: itemCopyId },
      select: { price: true },
    });
    if (!itemCopy) {
      throw new NotFoundException(`Item copy with id "${itemCopyId}" was not found`);
    }

    const minimumAmount = itemCopy.price * 10;
    if (amount < minimumAmount) {
      throw new BadRequestException(
        `Compensation amount must be at least 10x item price (${minimumAmount})`,
      );
    }
  }
}
