import { LibraryPointType, LiteratureType, ReaderCategory } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsUUID, Min } from 'class-validator';

export class CreateLoanPolicyDto {
  @IsEnum(ReaderCategory)
  category!: ReaderCategory;

  @IsEnum(LibraryPointType)
  libraryPointType!: LibraryPointType;

  @IsEnum(LiteratureType)
  literatureType!: LiteratureType;

  @IsOptional()
  @IsUUID()
  libraryPointId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxItems?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  loanDays?: number;

  @IsOptional()
  @IsBoolean()
  isInterlibraryAllowed?: boolean;
}

export class UpdateLoanPolicyDto {
  @IsOptional()
  @IsEnum(ReaderCategory)
  category?: ReaderCategory;

  @IsOptional()
  @IsEnum(LibraryPointType)
  libraryPointType?: LibraryPointType;

  @IsOptional()
  @IsEnum(LiteratureType)
  literatureType?: LiteratureType;

  @IsOptional()
  @IsUUID()
  libraryPointId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxItems?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  loanDays?: number;

  @IsOptional()
  @IsBoolean()
  isInterlibraryAllowed?: boolean;
}
