import {
  BadRequestException,
  ConflictException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

export function handlePrismaError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target)
        ? error.meta?.target.join(', ')
        : 'unique field';
      Logger.error(`Unique constraint failed: ${target}`, error);
      throw new ConflictException(`Unique constraint failed: ${target}`);
    }

    if (error.code === 'P2025') {
      throw new NotFoundException('Requested record was not found');
    }

    throw new BadRequestException(error.message);
  }

  throw error;
}
