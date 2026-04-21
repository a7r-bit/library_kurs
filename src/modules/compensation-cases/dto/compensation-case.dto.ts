import { CompensationType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateCompensationCaseDto {
  @IsUUID()
  readerId!: string;

  @IsOptional()
  @IsUUID()
  loanId?: string;

  @IsOptional()
  @IsUUID()
  itemCopyId?: string;

  @IsOptional()
  @IsUUID()
  replacementPublicationId?: string;

  @IsEnum(CompensationType)
  type!: CompensationType;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount!: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  resolvedAt?: Date;
}

export class UpdateCompensationCaseDto {
  @IsOptional()
  @IsUUID()
  readerId?: string;

  @IsOptional()
  @IsUUID()
  loanId?: string;

  @IsOptional()
  @IsUUID()
  itemCopyId?: string;

  @IsOptional()
  @IsUUID()
  replacementPublicationId?: string;

  @IsOptional()
  @IsEnum(CompensationType)
  type?: CompensationType;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  resolvedAt?: Date;
}
