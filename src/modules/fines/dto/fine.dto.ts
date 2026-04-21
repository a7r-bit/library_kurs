import { FineStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateFineDto {
  @IsUUID()
  readerId!: string;

  @IsOptional()
  @IsUUID()
  loanId?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount!: number;

  @IsString()
  reason!: string;

  @IsOptional()
  @IsEnum(FineStatus)
  status?: FineStatus;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  paidAt?: Date;
}

export class UpdateFineDto {
  @IsOptional()
  @IsUUID()
  readerId?: string;

  @IsOptional()
  @IsUUID()
  loanId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsEnum(FineStatus)
  status?: FineStatus;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  paidAt?: Date;
}
