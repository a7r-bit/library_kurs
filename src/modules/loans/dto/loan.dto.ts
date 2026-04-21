import { LoanStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsOptional, IsUUID } from 'class-validator';

export class CreateLoanDto {
  @IsUUID()
  readerId!: string;

  @IsUUID()
  itemCopyId!: string;

  @IsUUID()
  libraryPointId!: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  issuedAt?: Date;

  @Type(() => Date)
  @IsDate()
  dueAt!: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  returnedAt?: Date;

  @IsOptional()
  @IsEnum(LoanStatus)
  status?: LoanStatus;
}

export class UpdateLoanDto {
  @IsOptional()
  @IsUUID()
  readerId?: string;

  @IsOptional()
  @IsUUID()
  itemCopyId?: string;

  @IsOptional()
  @IsUUID()
  libraryPointId?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  issuedAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  dueAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  returnedAt?: Date;

  @IsOptional()
  @IsEnum(LoanStatus)
  status?: LoanStatus;
}
