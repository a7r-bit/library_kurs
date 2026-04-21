import { InterlibraryOrderStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateInterlibraryOrderDto {
  @IsUUID()
  readerId!: string;

  @IsOptional()
  @IsUUID()
  libraryPointId?: string;

  @IsOptional()
  @IsUUID()
  publicationId?: string;

  @IsString()
  requestedTitle!: string;

  @IsOptional()
  @IsString()
  requestedAuthor?: string;

  @IsOptional()
  @IsEnum(InterlibraryOrderStatus)
  status?: InterlibraryOrderStatus;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  orderedAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  receivedAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  closedAt?: Date;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateInterlibraryOrderDto {
  @IsOptional()
  @IsUUID()
  readerId?: string;

  @IsOptional()
  @IsUUID()
  libraryPointId?: string;

  @IsOptional()
  @IsUUID()
  publicationId?: string;

  @IsOptional()
  @IsString()
  requestedTitle?: string;

  @IsOptional()
  @IsString()
  requestedAuthor?: string;

  @IsOptional()
  @IsEnum(InterlibraryOrderStatus)
  status?: InterlibraryOrderStatus;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  orderedAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  receivedAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  closedAt?: Date;

  @IsOptional()
  @IsString()
  note?: string;
}
