import { LiteratureType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreatePublicationDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsEnum(LiteratureType)
  literatureType!: LiteratureType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  publishYear?: number;

  @IsOptional()
  @IsString()
  isbn?: string;

  @IsOptional()
  @IsString()
  catalogCode?: string;

  @IsOptional()
  @IsString()
  publisher?: string;

  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  authorIds!: string[];
}

export class UpdatePublicationDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @IsOptional()
  @IsEnum(LiteratureType)
  literatureType?: LiteratureType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  publishYear?: number;

  @IsOptional()
  @IsString()
  isbn?: string;

  @IsOptional()
  @IsString()
  catalogCode?: string;

  @IsOptional()
  @IsString()
  publisher?: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  authorIds?: string[];
}
