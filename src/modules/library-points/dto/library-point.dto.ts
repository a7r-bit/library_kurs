import { LibraryPointType } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateLibraryPointDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEnum(LibraryPointType)
  type!: LibraryPointType;
}

export class UpdateLibraryPointDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsEnum(LibraryPointType)
  type?: LibraryPointType;
}
