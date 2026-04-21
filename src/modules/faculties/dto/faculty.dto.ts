import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateFacultyDto {
  @IsString()
  @IsNotEmpty()
  name!: string;
}

export class UpdateFacultyDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;
}
