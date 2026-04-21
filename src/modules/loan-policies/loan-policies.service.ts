import { Injectable, NotFoundException } from '@nestjs/common';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { handlePrismaError } from '../../common/prisma/prisma-error.utils';
import { ListResponse } from '../../common/types/list-response';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLoanPolicyDto, UpdateLoanPolicyDto } from './dto/loan-policy.dto';

@Injectable()
export class LoanPoliciesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLoanPolicyDto) {
    try {
      return await this.prisma.loanPolicy.create({ data: dto });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAll(query: ListQueryDto): Promise<ListResponse<any>> {
    const [items, total] = await Promise.all([
      this.prisma.loanPolicy.findMany({
        skip: query.skip,
        take: query.take,
        include: { libraryPoint: true },
      }),
      this.prisma.loanPolicy.count(),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const item = await this.prisma.loanPolicy.findUnique({
      where: { id },
      include: { libraryPoint: true },
    });
    if (!item) {
      throw new NotFoundException(`Loan policy with id "${id}" was not found`);
    }
    return item;
  }

  async update(id: string, dto: UpdateLoanPolicyDto) {
    try {
      return await this.prisma.loanPolicy.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async remove(id: string) {
    try {
      return await this.prisma.loanPolicy.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
