import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateStudyGroupDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsUUID()
  facultyId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  courseNumber!: number;
}

export class UpdateStudyGroupDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsUUID()
  facultyId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  courseNumber?: number;
}
