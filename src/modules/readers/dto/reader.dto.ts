import { ReaderCategory } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export class StudentProfileDto {
  @IsUUID()
  groupId!: string;
}

export class TeacherProfileDto {
  @IsUUID()
  departmentId!: string;

  @IsOptional()
  @IsString()
  academicDegree?: string;

  @IsOptional()
  @IsString()
  academicRank?: string;
}

export class StaffProfileDto {
  @IsUUID()
  departmentId!: string;

  @IsString()
  @IsNotEmpty()
  position!: string;
}

export class TemporaryProfileDto {
  @IsOptional()
  @IsString()
  organization?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  expiresAt?: Date;

  @IsOptional()
  @IsBoolean()
  readingRoomOnly?: boolean;
}

export class CreateReaderDto {
  @IsString()
  @IsNotEmpty()
  libraryCardNumber!: string;

  @IsEnum(ReaderCategory)
  category!: ReaderCategory;

  @IsString()
  @IsNotEmpty()
  firstName!: string;

  @IsString()
  @IsNotEmpty()
  lastName!: string;

  @IsOptional()
  @IsString()
  middleName?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  registeredAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  leftAt?: Date;

  @IsOptional()
  @ValidateNested()
  @Type(() => StudentProfileDto)
  studentProfile?: StudentProfileDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TeacherProfileDto)
  teacherProfile?: TeacherProfileDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => StaffProfileDto)
  staffProfile?: StaffProfileDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TemporaryProfileDto)
  temporaryProfile?: TemporaryProfileDto;
}

export class UpdateReaderDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  libraryCardNumber?: string;

  @IsOptional()
  @IsEnum(ReaderCategory)
  category?: ReaderCategory;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lastName?: string;

  @IsOptional()
  @IsString()
  middleName?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  registeredAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  leftAt?: Date;

  @IsOptional()
  @ValidateNested()
  @Type(() => StudentProfileDto)
  studentProfile?: StudentProfileDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TeacherProfileDto)
  teacherProfile?: TeacherProfileDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => StaffProfileDto)
  staffProfile?: StaffProfileDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TemporaryProfileDto)
  temporaryProfile?: TemporaryProfileDto;
}
