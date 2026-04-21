import { ItemCopyStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateItemCopyDto {
  @IsUUID()
  publicationId!: string;

  @IsString()
  inventoryNumber!: string;

  @IsOptional()
  @IsEnum(ItemCopyStatus)
  status?: ItemCopyStatus;

  @IsUUID()
  libraryPointId!: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  receivedAt?: Date;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsBoolean()
  isInterlibrary?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  lostAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  writtenOffAt?: Date;
}

export class UpdateItemCopyDto {
  @IsOptional()
  @IsUUID()
  publicationId?: string;

  @IsOptional()
  @IsString()
  inventoryNumber?: string;

  @IsOptional()
  @IsEnum(ItemCopyStatus)
  status?: ItemCopyStatus;

  @IsOptional()
  @IsUUID()
  libraryPointId?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  receivedAt?: Date;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsBoolean()
  isInterlibrary?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  lostAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  writtenOffAt?: Date;
}
